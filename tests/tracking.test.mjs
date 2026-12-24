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

test('ignore weak, out of zone, tiny, oversized, elongated and low starts',()=>{
  const filters={...config.filters,zone:[0,20,299,230]}
  const t=new Tracker(bins,300,{...config,filters})
  const rejected=[
    box(10), box(120), {...box(50),score:0.54},
    {...box(50,40,'chai_nhua'),score:0.59}, {...box(50,40,'rac_khac'),score:0.64},
    {...box(50),rect:[39,49,41,51]}, {...box(50),rect:[0,0,298,150]},
    {...box(50),rect:[0,40,120,46]}
  ]
  t.update(rejected,0)
  assert.equal(t.track,null)
  assert.equal(t.rejected.size,4)
  t.update([...rejected,{...box(20),score:0.55}],50)
  assert.equal(t.track.last.cy,20)
})

test('stable lock, no new target on distraction or lost frame',()=>{
  const t=new Tracker(bins,300)
  t.update([box(20)],0)
  t.update([box(35)],40)
  assert.equal(t.track.id,undefined)
  t.update([box(50)],80)
  assert.equal(t.track.id,1)
  t.update([box(60,90),box(60,40,'rac_khac'),box(65)],120)
  assert.equal(t.track.last.cy,65)
  t.update([box(70,140),box(40,40,'rac_khac')],160)
  assert.equal(t.track.box,null)
  assert.equal(t.track.id,1)
  assert.equal(t.track.label,'giay')
  t.update([box(80)],200)
  assert.equal(t.track.id,1)
})

test('stationary background releases lock and remains suppressed until it moves',()=>{
  const t=new Tracker(bins,300)
  for(let i=0;i<=20;i++)t.update([box(35+i%2)],i*100)
  assert.equal(t.track,null)
  t.update([box(35),{...box(25,140),score:0.7}],2100)
  assert.equal(t.track.last.x,140)
})

test('fast crossing with a single observation in the bin is not confirmed',()=>{
  const t=new Tracker(bins,300)
  for(const [i,y] of [20,42,78,112,161].entries()){
    assert.equal(t.update([box(y)],40*i),undefined)
  }
})

test('switching inference size during a fall preserves ROI coordinates and track ID',()=>{
  const t=new Tracker(bins,300,config,400)
  let event
  for(const [i,y] of [25,50,80,105,125].entries()){
    const width=[384,512,640,512,384][i], height=Math.round(width*300/400)
    const detection=box(y,140,'rac_khac')
    detection.rect=detection.rect.map((v,k)=>v*(k%2?height/300:width/400))
    event=t.update([detection],i*40,width,height)
    assert.ok(Math.abs(t.track.last.x-140)<1e-6)
    assert.ok(Math.abs(t.track.last.y-y)<1e-6)
  }
  assert.equal(event.trackId,1)
  assert.equal(event.binId,'bin_general')
  assert.equal(event.correct,true)
})
