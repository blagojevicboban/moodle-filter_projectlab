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

/**
 * Orthogonal routing of relations, after the wire router of LogicLab (filter_logiclab/ui/dcroute): a line leaves a
 * port on one side of a box, and of a set of candidate paths the router keeps the one that does not cross a box, does
 * not lie on top of another line, and is short with few bends. Pure functions.
 *
 * @module     filter_projectlab/ui/route-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

// Long enough for a diamond or a triangle before the first bend.
const STUB = 24;
const MARGIN = 8;
const PARTS = [0.5, 0.25, 0.75];

/**
 * The ports of a box: three on each side, the middle one first.
 *
 * @param {{x: number, y: number, width: number, height: number}} b
 * @returns {{x: number, y: number, dx: number, dy: number, side: number, off: number}[]}
 */
export const ports = (b) => {
    const result = [];
    PARTS.forEach((part, off) => {
        const x = Math.round(b.x + b.width * part);
        const y = Math.round(b.y + b.height * part);
        result.push(
            {x, y: b.y, dx: 0, dy: -1, side: 0, off},
            {x: b.x + b.width, y, dx: 1, dy: 0, side: 1, off},
            {x, y: b.y + b.height, dx: 0, dy: 1, side: 2, off},
            {x: b.x, y, dx: -1, dy: 0, side: 3, off}
        );
    });
    return result;
};

const segments = (points) => {
    const result = [];
    for (let i = 1; i < points.length; i++) {
        const p = points[i - 1];
        const q = points[i];
        if (p.x !== q.x || p.y !== q.y) {
            result.push({x1: p.x, y1: p.y, x2: q.x, y2: q.y});
        }
    }
    return result;
};

const overlapOf = (a1, a2, b1, b2) => Math.max(0, Math.min(Math.max(a1, a2), Math.max(b1, b2)) -
    Math.max(Math.min(a1, a2), Math.min(b1, b2)));

// Length of a horizontal or vertical segment inside a rectangle.
const inside = (s, r) => {
    if (s.y1 === s.y2) {
        return s.y1 > r.y1 && s.y1 < r.y2 ? overlapOf(s.x1, s.x2, r.x1, r.x2) : 0;
    }
    return s.x1 > r.x1 && s.x1 < r.x2 ? overlapOf(s.y1, s.y2, r.y1, r.y2) : 0;
};

// Cost of sharing a line with, or crossing, a segment routed before.
const meet = (s, o) => {
    const horizontal = s.y1 === s.y2;
    if (horizontal === (o.y1 === o.y2)) {
        if (horizontal) {
            return Math.abs(s.y1 - o.y1) < 6 ? overlapOf(s.x1, s.x2, o.x1, o.x2) * 20 : 0;
        }
        return Math.abs(s.x1 - o.x1) < 6 ? overlapOf(s.y1, s.y2, o.y1, o.y2) * 20 : 0;
    }
    const h = horizontal ? s : o;
    const v = horizontal ? o : s;
    return v.x1 > Math.min(h.x1, h.x2) && v.x1 < Math.max(h.x1, h.x2) &&
        h.y1 > Math.min(v.y1, v.y2) && h.y1 < Math.max(v.y1, v.y2) ? 60 : 0;
};

// The cost of a path; its first and last segments are the stubs, which may touch their own boxes.
const cost = (points, obstacles, taken) => {
    const parts = segments(points);
    let total = 0;
    parts.forEach((s, i) => {
        total += Math.abs(s.x2 - s.x1) + Math.abs(s.y2 - s.y1);
        obstacles.forEach((r) => {
            const length = inside(s, r);
            if (length > 0 && !(r.own && (i === 0 || i === parts.length - 1))) {
                total += 1000 + length * 20;
            }
        });
        taken.forEach((o) => {
            total += meet(s, o);
        });
        if (i > 0) {
            const p = parts[i - 1];
            const turned = (p.y1 === p.y2) !== (s.y1 === s.y2);
            total += turned ? 15 : 0;
            const back = !turned && ((p.x2 - p.x1) * (s.x2 - s.x1) < 0 || (p.y2 - p.y1) * (s.y2 - s.y1) < 0);
            total += back ? 2000 : 0;
        }
    });
    return total;
};

// Remove repeated points and points in the middle of a straight run.
const simplify = (points) => {
    const result = [];
    points.forEach((p) => {
        const last = result[result.length - 1];
        if (last && last.x === p.x && last.y === p.y) {
            return;
        }
        const previous = result[result.length - 2];
        if (previous && ((previous.x === last.x && last.x === p.x && (last.y - previous.y) * (p.y - last.y) > 0) ||
                (previous.y === last.y && last.y === p.y && (last.x - previous.x) * (p.x - last.x) > 0))) {
            result[result.length - 1] = p;
            return;
        }
        result.push(p);
    });
    return result;
};

// The best path between two ports.
const connect = (a, b, from, to, obstacles, taken) => {
    const sa = {x: a.x + a.dx * STUB, y: a.y + a.dy * STUB};
    const sb = {x: b.x + b.dx * STUB, y: b.y + b.dy * STUB};
    // Channels: half way, and around the two boxes.
    const xs = [Math.round((sa.x + sb.x) / 2), Math.min(from.x, to.x) - STUB,
        Math.max(from.x + from.width, to.x + to.width) + STUB];
    const ys = [Math.round((sa.y + sb.y) / 2), Math.min(from.y, to.y) - STUB,
        Math.max(from.y + from.height, to.y + to.height) + STUB];
    const candidates = [
        [{x: sb.x, y: sa.y}],
        [{x: sa.x, y: sb.y}],
        ...xs.map((x) => [{x, y: sa.y}, {x, y: sb.y}]),
        ...ys.map((y) => [{x: sa.x, y}, {x: sb.x, y}]),
    ];
    let best = null;
    candidates.forEach((middle) => {
        const points = [a, sa, ...middle, sb, b];
        const value = cost(points, obstacles, taken);
        if (!best || value < best.value) {
            best = {value, points};
        }
    });
    return best;
};

const selfLoop = (b, n) => {
    const out = STUB + n * 12;
    const x = b.x + b.width;
    const y = Math.round(b.y + Math.min(b.height / 2, 24));
    const px = Math.round(x - Math.min(b.width / 3, 40));
    return [{x, y}, {x: x + out, y}, {x: x + out, y: b.y - out}, {x: px, y: b.y - out}, {x: px, y: b.y}];
};

/**
 * Route every relation, in their order.
 *
 * @param {Object[]} relations
 * @param {Map<string, Object>} byId boxes by element id
 * @param {Object[]} boxes
 * @returns {{x: number, y: number}[][]} the points of each relation
 */
export const routeAll = (relations, byId, boxes) => {
    const taken = [];
    const loops = new Map();
    const used = new Set();
    return relations.map((relation) => {
        const from = byId.get(relation.from);
        const to = byId.get(relation.to);
        let points;
        if (from === to) {
            const n = loops.get(from.id) || 0;
            loops.set(from.id, n + 1);
            points = selfLoop(from, n);
        } else {
            // Boundaries and lanes are crossed freely, a node by the lines of what is inside it.
            const holds = (b, other) => b !== other && other.x >= b.x && other.y >= b.y &&
                other.x + other.width <= b.x + b.width && other.y + other.height <= b.y + b.height;
            const obstacles = boxes.filter((b) => b.type !== 'system' && b.type !== 'lane' &&
                !(b.type === 'node' && (holds(b, from) || holds(b, to)))).map((b) => ({
                x1: b.x - MARGIN, y1: b.y - MARGIN, x2: b.x + b.width + MARGIN, y2: b.y + b.height + MARGIN,
                own: b === from || b === to,
            }));
            const key = (b, p) => `${b.id} ${p.side} ${p.off}`;
            const penalty = (p, q) => (used.has(key(from, p)) ? 200 : 0) + (used.has(key(to, q)) ? 200 : 0) +
                (p.off ? 4 : 0) + (q.off ? 4 : 0);
            // A diamond and a circle are joined only in the middle of their sides.
            const portsOf = (b) => ports(b).filter((p) => !p.off || !['start', 'end', 'decision'].includes(b.type));
            const starts = portsOf(from);
            const ends = portsOf(to);
            const evaluate = (p, q) => {
                const path = connect(p, q, from, to, obstacles, taken);
                return {p, q, points: path.points, value: path.value + penalty(p, q)};
            };
            // The sides first with the middle ports, then the other ports of the best three pairs of sides.
            const middle = starts.slice(0, 4).flatMap((p) => ends.slice(0, 4).map((q) => evaluate(p, q)));
            middle.sort((a, b) => a.value - b.value);
            let best = middle[0];
            middle.slice(0, 3).forEach((m) => {
                starts.filter((p) => p.side === m.p.side).forEach((p) => {
                    ends.filter((q) => q.side === m.q.side).forEach((q) => {
                        const candidate = evaluate(p, q);
                        if (candidate.value < best.value) {
                            best = candidate;
                        }
                    });
                });
            });
            used.add(key(from, best.p));
            used.add(key(to, best.q));
            points = best.points;
        }
        points = simplify(points);
        taken.push(...segments(points));
        return points;
    });
};
