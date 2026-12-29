import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayPlan } from '../js/plan.js';

const CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const events = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').split('BEGIN:VEVENT').slice(1).map((e) => ({
  days: e.match(/BYDAY=(.*)\r\n/)[1].split(','),
  title: e.match(/SUMMARY:(.*)\r\n/)[1],
  start: e.match(/DTSTART;TZID=Europe\/Prague:(\d{8})T(\d{4})/),
  alarm: e.includes('BEGIN:VALARM'),
}));

test('připomínky odpovídají plánu a začínají ve správný den', () => {
  const list = [...events('pripominky-cviceni.ics'), ...events('pripominky-chuze.ics')];
  for (const e of list) {
    const d = e.start[1];
    const weekday = new Date(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6)).getDay();
    assert.ok(e.days.includes(CODES[weekday]), e.title);
    assert.ok(e.alarm);
  }
  for (let d = 1; d <= 6; d++) {
    const e = list.filter((x) => x.title.startsWith('Cvičení') && x.days.includes(CODES[d]));
    assert.equal(e.length, 1);
    assert.equal(e[0].title.toLowerCase(), `cvičení: ${dayPlan(d).title.toLowerCase()}`);
    assert.equal(e[0].start[2], '1130');
  }
});
