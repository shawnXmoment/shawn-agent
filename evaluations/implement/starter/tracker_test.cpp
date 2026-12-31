#include "tracker.h"

#include <cassert>

int main() {
    int notifications = 0;
    Tracker tracker([&](unsigned, State) { ++notifications; });
    tracker.start(1);
    assert(tracker.on_report(1, State::done));
    assert(tracker.current() == State::done);
    assert(notifications == 1);

    tracker.start(2);
    assert(tracker.on_query(2, State::failed));
    assert(tracker.current() == State::failed);
    return 0;
}
