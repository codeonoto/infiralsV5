import test from 'node:test';
import assert from 'node:assert/strict';
import {articleAuthorNames,articleCalendarDay,articleChartMaximum} from '../src/lib/admin/article-analytics-model.ts';
test('author handles do not split one author into separate chart rows',()=>{
  assert.deepEqual(articleAuthorNames('Deepanshu Sahu (SBlock)'),articleAuthorNames('Deepanshu Sahu'));
  assert.deepEqual(articleAuthorNames('Deepanshu Sahu (SBlock), Rupesh Ankushwad (Rupesh Plays)'),['Deepanshu Sahu','Rupesh Ankushwad']);
  assert.deepEqual(articleAuthorNames('A, A'),['A']);
});
test('calendar uses IST across UTC month boundaries and ignores invalid dates',()=>{
  assert.equal(articleCalendarDay('2026-09-30T20:00:00Z'),'2026-10-01');
  assert.equal(articleCalendarDay(null),null);
  assert.equal(articleCalendarDay('invalid'),null);
});
test('chart range is the selected category maximum plus ten',()=>{
  assert.equal(articleChartMaximum([{value:9},{value:5},{value:1}]),19);
  assert.equal(articleChartMaximum([{value:5},{value:2}]),15);
  assert.equal(articleChartMaximum([]),10);
  assert.equal(articleChartMaximum([{value:null},{value:NaN},{value:0}]),10);
});
