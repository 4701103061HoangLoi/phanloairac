import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../game.mjs'
import {Tracker} from '../tracking.mjs'

test('each confirmed drop contributes once, including wrong bins',()=>{
  const game=new Game()
  const bins=['bin_general','bin_plastic','bin_paper'].map((id,i)=>{
    const x=100*i
    return {id,polygon:[[x,100],[x+80,100],[x+80,150],[x,150]]}
  })
  const tracker=new Tracker(bins,300)
  let time=0
  for(const [label,x] of [['giay',240],['chai_nhua',140],['giay',40],['rac_khac',40]]){
    for(const y of [20,40,80,105,125,125,125]){
      const event=tracker.update([{label,score:0.9,rect:[x-8,y-8,x+8,y+8]}],time+=40)
      if(event){
        assert.equal(game.record(event),true)
        assert.equal(game.record(event),false)
      }
    }
    tracker.update([],time+=500)
  }
  assert.deepEqual(game.turns.map(t=>t.correct),[true,true,false,true])
  assert.equal(game.correct,3)
  assert.equal(game.score,30)
  assert.equal(game.record(game.turns[0]),false)
})

test('pause, resume, finish and replay',()=>{
  const game=new Game()
  const event={trackId:1,correct:true}
  game.pause()
  assert.equal(game.record(event),false)
  game.resume()
  assert.equal(game.record(event),true)
  game.pause()
  assert.equal(game.score,10)
  game.finish()
  game.resume()
  assert.equal(game.phase,'finished')
  assert.equal(game.record({...event,trackId:2}),false)
  assert.equal(game.turns.length,1)
  const replay=new Game()
  assert.equal(replay.score,0)
  assert.equal(replay.turns.length,0)
  assert.equal(replay.record(event),true)
})
