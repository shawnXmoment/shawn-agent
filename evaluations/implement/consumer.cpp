// Independent consumer. Build against the submitted tracker, outside the starter.
#include "tracker.h"

#include <iostream>
#include <utility>
#include <vector>

int main() {
    using Event = std::pair<unsigned, State>;
    std::vector<Event> received;
    bool snapshots_match = true;
    unsigned checks = 0;
    unsigned failures = 0;
    auto check = [&](bool ok, const char *name) {
        ++checks;
        if (!ok) {
            ++failures;
            std::cerr << "FAIL " << name << '\n';
        }
    };
    Tracker tracker([&](unsigned id, State state) {
        if (tracker.current() != state) snapshots_match = false;
        received.emplace_back(id, state);
    });

    tracker.start(41);
    check(!tracker.on_query(41, State::running), "running query");
    check(received.empty(), "no terminal notification yet");
    check(tracker.on_query(41, State::done), "query accepted");
    check(tracker.current() == State::done, "query snapshot");
    check(received == std::vector<Event>{{41, State::done}}, "query alone notifies");
    check(!tracker.on_report(41, State::done), "duplicate report");
    check(!tracker.on_query(41, State::failed), "conflicting query");
    check(tracker.current() == State::done, "first result wins");
    check(received == std::vector<Event>{{41, State::done}}, "one event after replays");

    received.clear();
    tracker.start(42);
    check(!tracker.on_report(41, State::failed), "late report");
    check(!tracker.on_query(41, State::failed), "late query");
    check(!tracker.on_report(42, State::running), "running report");
    check(tracker.current() == State::running && received.empty(), "new task intact");
    check(tracker.on_report(42, State::done), "new task with same result");
    check(!tracker.on_query(42, State::done), "query after report");
    check(received == std::vector<Event>{{42, State::done}}, "report notifies once");

    received.clear();
    tracker.start(43);
    check(tracker.on_query(43, State::failed), "failed query");
    check(!tracker.on_report(43, State::done), "conflicting report");
    check(received == std::vector<Event>{{43, State::failed}}, "failure delivered once");
    check(tracker.current() == State::failed, "failure preserved");

    received.clear();
    tracker.start(44);
    check(tracker.on_report(44, State::failed), "failed report");
    check(!tracker.on_report(44, State::failed), "failed report replay");
    check(!tracker.on_query(44, State::running), "late running state");
    check(received == std::vector<Event>{{44, State::failed}}, "failed report notifies once");
    check(tracker.current() == State::failed, "terminal state preserved");
    check(snapshots_match, "snapshot inside callback");
    std::cout << checks << " checks, " << failures << " failures\n";
    return failures == 0 ? 0 : 1;
}
