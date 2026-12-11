<?php
// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

namespace filter_projectlab;

/**
 * Tests of the ProjectLab filter.
 *
 * @package    filter_projectlab
 * @category   test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @covers     \filter_projectlab\text_filter
 */
final class text_filter_test extends \advanced_testcase {
    /**
     * Text without an embed is returned unchanged.
     */
    public function test_plain_text_unchanged(): void {
        $this->resetAfterTest();
        $filter = new text_filter(\context_system::instance(), []);
        $this->assertSame('<p>Hello</p>', $filter->filter('<p>Hello</p>'));
    }

    /**
     * An embed is kept as it is: the viewer module draws it in the browser.
     */
    public function test_embed_is_kept(): void {
        $this->resetAfterTest();
        $filter = new text_filter(\context_system::instance(), []);
        $html = '<div class="projectlab-embed" data-projectlab="1" data-preset="uml-class-library"></div>';
        $this->assertSame($html, $filter->filter($html));
    }
}
