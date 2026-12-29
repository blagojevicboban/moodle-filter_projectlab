@filter @filter_projectlab @javascript
Feature: Render an embedded ProjectLab exercise
  In order to practise UML modelling and project management
  As a student
  I need embedded ProjectLab exercises to render interactively on a Moodle page

  Background:
    Given the following "courses" exist:
      | fullname | shortname |
      | Course 1 | C1        |
    And the following "users" exist:
      | username | firstname | lastname | email                |
      | student1 | Student   | One      | student1@example.com |
    And the following "course enrolments" exist:
      | user     | course | role    |
      | student1 | C1     | student |
    And the "projectlab" filter is "on"
    And the following "activities" exist:
      | activity | course | idnumber | name           | content                                                                                     |
      | page     | C1     | page1    | ProjectLab lab | <div class="projectlab-embed" data-projectlab="1" data-preset="uml-class-library"></div>    |

  Scenario: Student opens a page with an embedded ProjectLab preset
    When I am on the "page1" "page activity" page logged in as student1
    Then ".filter-projectlab-workspace" "css_element" should exist
    And ".filter-projectlab-diagram" "css_element" should be visible

