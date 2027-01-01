import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { decodePositions, replacePosition } from '../src/lib/reading-position.ts'

const fingerprint = () => randomUUID().replaceAll('-', '')
const mark = () => ({id:fingerprint(), version:fingerprint(), block:0, offset:0, progress:0})

test('an absent local key, opt-in with no positions and invalid records are distinct', () => {
  assert.equal(decodePositions(null), null)
  assert.deepEqual(decodePositions('[]'), [])
  const initial = mark()
  assert.deepEqual(decodePositions(JSON.stringify([initial])), [initial])
  const invalid = [null, {...initial,block:-1}, {...initial,block:1.2}, {...initial,id:randomUUID()},
    {...initial,offset:2}, {...initial,progress:-1}, {...initial,version:null}, {...initial,title:randomUUID()}]
  for (const item of invalid) assert.throws(() => decodePositions(JSON.stringify([item])))
  assert.throws(() => decodePositions(randomUUID()))
})

test('only the latest position per article is kept, with a hard cap and individual removal', () => {
  let list = []
  const entries = Array.from({length:41},mark)
  for (const item of entries) list = replacePosition(list,item.id,item)
  assert.equal(list.length,40)
  assert(!list.includes(entries[0]))
  assert.throws(() => decodePositions(JSON.stringify(entries)))
  const changed = {...entries[1], version:fingerprint(), progress:0.5}
  list = replacePosition(list,changed.id,changed)
  assert.equal(list.length,40)
  assert.equal(list[0],changed)
  assert(!list.includes(entries[1]))
  assert.deepEqual(replacePosition(list,changed.id),list.slice(1))
})
