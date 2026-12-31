#pragma once

#include <functional>

enum class State { running, done, failed };

class Tracker {
public:
    using Listener = std::function<void(unsigned, State)>;

    explicit Tracker(Listener listener);
    void start(unsigned id);
    bool on_query(unsigned id, State state);
    bool on_report(unsigned id, State state);
    State current() const;

private:
    Listener listener_;
    unsigned active_ = 0;
    State state_ = State::running;
};
