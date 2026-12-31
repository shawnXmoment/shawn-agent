cmake_minimum_required(VERSION 3.15)
project(tracker_exercise LANGUAGES CXX)

add_library(tracker STATIC tracker.cpp)
target_compile_features(tracker PUBLIC cxx_std_17)
target_include_directories(tracker PUBLIC "${CMAKE_CURRENT_SOURCE_DIR}")

enable_testing()
add_executable(tracker_test tracker_test.cpp)
target_link_libraries(tracker_test PRIVATE tracker)
add_test(NAME tracker_test COMMAND tracker_test)
