#pragma once
#include <functional>
#include <memory>
#include <string>

namespace shijie {
class GrammarEngine {
public:
    explicit GrammarEngine(const std::string& directory);
    ~GrammarEngine();
    std::string correct(const std::string& sentence, const std::function<bool()>& cancelled);
private:
    struct Impl;
    std::unique_ptr<Impl> impl;
};
}
