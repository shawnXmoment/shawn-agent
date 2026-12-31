#include "tracker.h"

#include <utility>

Tracker::Tracker(Listener listener) : listener_(std::move(listener)) {}

void Tracker::start(unsigned id) {
    active_ = id;
    state_ = State::running;
}

State Tracker::current() const {
    return state_;
}

bool Tracker::on_query(unsigned id, State state) {
    if (id != active_ || state_ != State::running || state == State::running) {
        return false;
    }
    state_ = state;
    return true;
}

bool Tracker::on_report(unsigned id, State state) {
    if (id != active_ || state_ != State::running || state == State::running) {
        return false;
    }
    state_ = state;
    listener_(id, state);
    return true;
}
