#include "GrammarEngine.hpp"
#include <iostream>
#include <stdexcept>
int main(int argc,char **argv){
    if(argc!=2)return 2;
    shijie::GrammarEngine model(argv[1]);
    int correct=0;
    constexpr const char* tests[][2]={
        {"This chart show the changes in travel habits.","This chart shows the changes in travel habits."},
        {"We should to protect the environment.","We should protect the environment."},
        {"He don't like reading books.","He doesn't like reading books."},
        {"I look forward to hear from you.","I look forward to hearing from you."},
        {"I enjoy reading books after work.","I enjoy reading books after work."},
        {"The number of students increased from 20 to 45.","The number of students increased from 20 to 45."}};
    for(const auto& row:tests){
        auto got=model.correct(row[0],[]{return false;});
        if(got==row[1])correct++;
        std::cout<<row[0]<<" -> "<<got<<std::endl;
    }
    if(!model.correct("I has an apple.",[]{return true;}).empty())return 3;
    if(!model.correct(std::string(3000,'x'),[]{return false;}).empty())return 4;
    std::cout<<"Matched "<<correct<<"/6 examples. Cancellation and length checks passed."<<std::endl;
    return correct==6?0:1;
}
