import test from 'node:test'
import assert from 'node:assert/strict'
import {Tracker, inside} from '../tracking.mjs'
import config from '../config/tracking.mjs'

const bins = ['bin_paper','bin_general','bin_plastic'].map((id,i)=>{
  const x = 100*i
  return {id,polygon:[[x,100],[x+80,100],[x+80,150],[x,150]]}
})
function box(y,x=40,label='giay'){
  return {label,score:0.9,rect:[x-5,y-10,x+5,y+10]}
}

test('point on border, inside, outside',()=>{
  for(const x of [0,40,80,81])assert.equal(inside(bins[0].polygon,{x,y:130}),x<=80)
})
test('fall, short loss, vote, one result, timeout and next turn',()=>{
  const t=new Tracker(bins,300)
  t.update([box(25)],0)
  assert.equal(t.track.state,'DETECTED')
  t.update([box(52)],40)
  t.update([],80)
  t.update([box(84)],120)
  assert.equal(t.track.state,'FALLING')
  assert.equal(t.update([box(103,40,'rac_khac')],160),undefined)
  const event=t.update([box(121)],200)
  assert.equal(event.trackId,1)
  assert.equal(event.binId,'bin_paper')
  assert.equal(event.correct,true)
  assert.equal(t.track.state,'BIN_DETECTED')
  for(let i=1;i<20;i++)assert.equal(t.update([box(125)],200+i*40),undefined)
  assert.equal(t.track.state,'RESULT')
  t.update([],1500)
  assert.equal(t.track,null)
  for(const [i,y] of [30,70,110].entries())t.update([box(y,140)],1600+i*60)
  const second=t.update([box(120,140)],1780)
  assert.equal(second.trackId,2)
  assert.equal(second.correct,false)
})
test('no event for stationary, horizontal, upward, boundary noise, starting inside or timeout',()=>{
  for(const path of [
    [[60],[60],[60],[60]], [[110,90],[110,75],[110,60],[110,40]],
    [[180],[160],[140],[120]], [[99],[100],[99],[101],[102]],
    [[101],[115],[135],[140]], [[30],[70],[105],null,[120]],
    [[30],[70],[110],[90],[95]]
  ]){
    const t=new Tracker(bins,300)
    let time=0
    for(const point of path){
      time+=point?50:500
      assert.equal(t.update(point?[box(...point)]:[],time),undefined)
    }
  }
})
test('nearest center, duplicate timestamp and bottom-center selection',()=>{
  const t=new Tracker(bins,300,{...config,point:'bottom-center'})
  t.update([box(30)],0)
  t.update([box(65,170),box(65)],40)
  assert.equal(t.track.last.x,40)
  t.update([box(91)],80)
  assert.equal(t.update([box(91)],80),undefined)
  assert.equal(t.update([box(99)],120).binId,'bin_paper')
})
