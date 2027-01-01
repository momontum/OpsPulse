#include "GrammarEngine.hpp"
#if __has_include(<onnxruntime/onnxruntime_cxx_api.h>)
#include <onnxruntime/onnxruntime_cxx_api.h>
#else
#include <onnxruntime_cxx_api.h>
#endif
#include <algorithm>
#include <array>
#include <cctype>
#include <fstream>
#include <limits>
#include <stdexcept>
#include <unordered_map>
#include <vector>

namespace shijie {
using std::string;
using std::vector;
using Numbers = vector<int64_t>;
using Values = vector<Ort::Value>;
constexpr size_t layers = 8, vocabSize = 32100;
static const string space = u8"▁";

// The names and dimensions below belong to the pinned T5-small merged decoder.
struct GrammarEngine::Impl {
    Ort::Env env{ORT_LOGGING_LEVEL_ERROR,"Shijie"};
    Ort::MemoryInfo mem = Ort::MemoryInfo::CreateCpu(OrtArenaAllocator,OrtMemTypeDefault);
    Ort::Session encoder{nullptr},decoder{nullptr};
    vector<string> pieces, outputNames, inputNames;
    vector<const char *> outputKeys, inputKeys;
    vector<double> weights;
    std::unordered_map<string,int> ids;
    size_t longest = 0;

    explicit Impl(const string &dir) {
        std::ifstream file(dir+"/vocab.tsv");
        string s;
        while(std::getline(file,s)){
            size_t split = s.rfind('\t');
            if(split==string::npos) throw std::runtime_error("Invalid vocabulary");
            int id = static_cast<int>(pieces.size());
            pieces.push_back(s.substr(0,split));
            weights.push_back(std::stod(s.substr(split+1)));
            if(id>=3 && id<32000) {
                ids.emplace(pieces.back(),id);
                longest = std::max(longest,pieces.back().size());
            }
        }
        if(pieces.size()!=vocabSize) throw std::runtime_error("Missing vocabulary");
        Ort::SessionOptions opts;
        opts.SetIntraOpNumThreads(2);
        opts.SetInterOpNumThreads(1);
        opts.SetGraphOptimizationLevel(GraphOptimizationLevel::ORT_ENABLE_BASIC);
        opts.DisableCpuMemArena();
        encoder=Ort::Session(env,(dir+"/encoder.onnx").c_str(),opts);
        decoder=Ort::Session(env,(dir+"/decoder.onnx").c_str(),opts);
        inputNames={"input_ids","encoder_hidden_states","encoder_attention_mask","use_cache_branch"};
        for(size_t n=0;n<layers;n++)
            for(auto type:{"decoder.key","decoder.value","encoder.key","encoder.value"})
                inputNames.push_back("past_key_values."+std::to_string(n)+"."+type);
        if(decoder.GetInputCount()!=inputNames.size()||decoder.GetOutputCount()!=4*layers+1)
            throw std::runtime_error("Unexpected model layout");
        Ort::AllocatorWithDefaultOptions allocator;
        for(size_t i=0;i<decoder.GetOutputCount();i++){
            auto key=decoder.GetOutputNameAllocated(i,allocator);
            outputNames.emplace_back(key.get());
        }
        for(const auto &name:inputNames) inputKeys.push_back(name.c_str());
        for(const auto &name:outputNames) outputKeys.push_back(name.c_str());
    }
    Numbers tokenize(const string& text) const {
        string line;
        bool start = true;
        for(unsigned char ch:text) {
            if(std::isspace(ch)) {start=true;continue;}
            if(start) {line+=space;start=false;}
            line.push_back(static_cast<char>(ch));
        }
        const auto n=line.size();
        if(!n||n>2400) return {};
        vector<double> score(n+1,-std::numeric_limits<double>::infinity());
        vector<size_t> from(n+1);
        vector<int> tokens(n+1);
        score[0]=0;
        for(size_t i=0;i<n;i++) {
            if(i>0&&!tokens[i])continue;
            for(size_t j=i+1;j<=std::min(n,i+longest);j++) {
                if(j<n && (line[j]&0xc0)==0x80) continue;
                auto it=ids.find(line.substr(i,j-i));
                if(it==ids.end()) continue;
                const auto id=it->second;
                if(score[i]+weights[id]>score[j]){
                    score[j]=score[i]+weights[id];tokens[j]=id;from[j]=i;
                }
            }
        }
        if(!tokens[n])return {};
        Numbers result{1};
        for(size_t i=n;i>0;i=from[i]) result.push_back(tokens[i]);
        std::reverse(result.begin(),result.end());
        return result;
    }
    Ort::Value matrix(Numbers& values) {
        int64_t shape[]={1,static_cast<int64_t>(values.size())};
        return Ort::Value::CreateTensor<int64_t>(mem,values.data(),values.size(),shape,2);
    }
    string run(const string &sentence, const std::function<bool()> &cancelled){
        if(cancelled())return {};
        auto input=tokenize(sentence);
        if(input.size()<3||input.size()>128)return {};
        Numbers attention(input.size(),1), next{0};
        const char* encIn[]={"input_ids","attention_mask"};
        const char* encOut[]={"last_hidden_state"};
        Ort::Value encValues[]={matrix(input),matrix(attention)};
        auto hidden=encoder.Run(Ort::RunOptions{nullptr},encIn,encValues,2,encOut,1);
        float dummy=0;
        int64_t emptyShape[]={1,6,0,64}, boolShape[]={1};
        auto empty=Ort::Value::CreateTensor<float>(mem,&dummy,0,emptyShape,4);
        bool cache=false;
        auto useCache=Ort::Value::CreateTensor<bool>(mem,&cache,1,boolShape,1);
        auto current=matrix(next);
        Values initial,previous;
        string text;
        auto& api=Ort::GetApi();
        for(size_t step=0;step<input.size()+18;step++) {
            if(cancelled())return {};
            cache=step!=0;
            vector<const OrtValue*> inputs{current,hidden[0],encValues[1],useCache};
            for(size_t i=0;i<layers*4;i++) {
                if(!cache)inputs.push_back(empty);
                else {
                    auto &values=(i%4>=2 || step==1)?initial:previous;
                    inputs.push_back(values[1+i]);
                }
            }
            vector<OrtValue*> buf(outputKeys.size(),nullptr);
            Values out;
            out.reserve(buf.size());
            auto status=api.Run(decoder,nullptr,inputKeys.data(),inputs.data(),inputs.size(),
                                outputKeys.data(),outputKeys.size(),buf.data());
            for(auto *v:buf)out.emplace_back(v);
            Ort::ThrowOnError(status);
            if(out[0].GetTensorTypeAndShapeInfo().GetElementCount()<32000)
                throw std::runtime_error("Missing logits");
            auto scores=out[0].GetTensorData<float>();
            next[0]=std::max_element(scores+1,scores+32000)-scores;
            if(next[0]==1) {
                size_t pos=0;
                while((pos=text.find(space,pos))!=string::npos)text.replace(pos,space.size()," ");
                auto left=text.find_first_not_of(' ');
                return left==string::npos?string():text.substr(left,text.find_last_not_of(' ')-left+1);
            }
            if(next[0]<3)return {};
            text+=pieces[next[0]];
            if(step==0)initial=std::move(out);
            else previous=std::move(out);
        }
        return {};
    }
};
GrammarEngine::GrammarEngine(const string& dir):impl(std::make_unique<Impl>(dir)) {}
GrammarEngine::~GrammarEngine()=default;
string GrammarEngine::correct(const string& sentence,const std::function<bool()>& cancelled){
    return impl->run(sentence,cancelled);
}
}
