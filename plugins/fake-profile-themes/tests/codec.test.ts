import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
	decode3y3,
	decodeTags,
	encode3y3,
	normaliseHex,
	strip3y3,
	TAG_OFFSET,
} from '../js/lib/codec'

function hide(text: string) {
	return Array.from(text, character =>
		String.fromCodePoint(character.codePointAt(0)! + TAG_OFFSET),
	).join('')
}

test('encode produces the Vencord/YABDP4Nitro wire format', () => {
	const code = encode3y3('#5865f2', '#eb459e')
	assert.equal(code, ` ${hide('[#5865f2,#eb459e]')}`)
	assert.equal(decodeTags(code), '[#5865f2,#eb459e]')
})

test('round-trips both colours', () => {
	assert.deepEqual(
		decode3y3(`Hello${encode3y3('#5865f2', '#eb459e')}`),
		[0x5865f2, 0xeb459e],
	)
})

test('supports the older single-colour form', () => {
	assert.deepEqual(
		decode3y3(`Hello${encode3y3('#abcdef')}`),
		[0xabcdef, 0xabcdef],
	)
})

test('accepts a plain pair without brackets', () => {
	const code = ` ${hide('#112233,#445566')}`
	assert.deepEqual(decode3y3(code), [0x112233, 0x445566])
})

test('never decodes visible bio text', () => {
	assert.equal(decode3y3('My favourite colours are #5865f2 and #eb459e'), null)
})

test('rejects tokens that are not exactly #rrggbb', () => {
	const code = ` ${hide('[#12345,#1234567,#12345g,#abcdef]')}`
	assert.deepEqual(decode3y3(code), [0xabcdef, 0xabcdef])
	assert.equal(decode3y3(` ${hide('not a colour')}`), null)
})

test('normalises #rgb and bare hex', () => {
	assert.equal(normaliseHex('#ABC'), '#aabbcc')
	assert.equal(normaliseHex('5865f2'), '#5865f2')
	assert.equal(normaliseHex('#12345g'), null)
})

test('strips hidden code and its leading space from a displayed bio', () => {
	const encoded = `Hello${encode3y3('#5865f2', '#eb459e')} world`
	assert.equal(strip3y3(encoded), 'Hello world')
})
