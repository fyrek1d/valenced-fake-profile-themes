// Smoke-tests the built bundle against a small mock of the Valenced runtime.
// This is not a substitute for running on a device; it checks the DisplayProfile
// patches, Nitro-first fallback and cleanup without Discord.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { encode3y3 } from '../plugins/fake-profile-themes/js/lib/codec.ts'

const root = join(import.meta.dirname, '..')

class ThemeProfile {
	constructor(bio, themeColors = null) {
		this.userId = 'theme-user'
		this.bio = bio
		this.themeColors = themeColors
		this._userProfile = { bio, themeColors }
	}
	getPreviewThemeColors(pending) {
		return pending?.[0] != null ? pending : this.themeColors
	}
	hasThemeColors() {
		return this.themeColors?.[0] != null || this.themeColors?.[1] != null
	}
	getPreviewBio() {
		return { value: this.bio }
	}
	getBannerURL() {
		return null
	}
	get primaryColor() {
		return this.themeColors?.[0] ?? this.accentColor
	}
	get canUsePremiumProfileCustomization() {
		return false
	}
	get canEditThemes() {
		return this.canUsePremiumProfileCustomization
	}
}

const displayProfileFilter = { kind: 'display-profile' }

function patchInstead(proto, key, hook) {
	const descriptor = Object.getOwnPropertyDescriptor(proto, key)
	if (typeof proto[key] !== 'function')
		throw new Error(`not a function: ${key}`)
	const original = proto[key]
	Object.defineProperty(proto, key, {
		...descriptor,
		configurable: true,
		writable: true,
		value: function (...args) {
			return hook.call(this, args, (...a) => original.apply(this, a))
		},
	})
	return () => Object.defineProperty(proto, key, descriptor)
}

function patchAfter(proto, key, hook) {
	const descriptor = Object.getOwnPropertyDescriptor(proto, key)
	const original = proto[key]
	Object.defineProperty(proto, key, {
		...descriptor,
		configurable: true,
		writable: true,
		value: function (...args) {
			return hook(original.apply(this, args))
		},
	})
	return () => Object.defineProperty(proto, key, descriptor)
}

globalThis.valenced = {
	react: {
		React: {
			useState: value => [value, () => {}],
			useSyncExternalStore: (_subscribe, get) => get(),
		},
		ReactNative: { ScrollView: 'ScrollView', View: 'View' },
		ReactJSXRuntime: { jsx: () => null, jsxs: () => null },
	},
	modules: {
		finders: {
			lookupModule(filter) {
				if (filter === displayProfileFilter) return [ThemeProfile, 42]
				return [undefined, 0]
			},
			filters: {
				createFilterGenerator: () => () => displayProfileFilter,
				FilterScopes: { Initialized: 'initialized' },
				withName: name => ({ kind: 'name', name }),
			},
		},
	},
	patcher: { instead: patchInstead, after: patchAfter },
	components: { Page: 'Page' },
	discord: { design: { Design: {} } },
	externals: { ReactNativeClipboard: { Clipboard: { setString() {} } } },
}

let startConfig
globalThis.plugin = config => {
	startConfig = config
	return config
}

await import(
	pathToFileURL(join(root, 'plugins/fake-profile-themes/build/js/index.js'))
		.href
)
assert.ok(startConfig, 'plugin() should be called')

const cleanups = []
startConfig.start({
	cleanup: (...fns) => cleanups.push(...fns),
	jsonStorage: {
		cache: {
			nitroFirst: true,
			primaryColor: '#5865f2',
			accentColor: '#eb459e',
		},
		set: async () => {},
	},
	logger: { log: () => {}, warn: console.error },
	plugin: { reportError: message => console.error('reportError:', message) },
})

const bio = `Hello${encode3y3('#112233', '#445566')}`
const profile = new ThemeProfile(bio)
assert.deepEqual(profile.getPreviewThemeColors(), [0x112233, 0x445566])
assert.equal(profile.hasThemeColors(), true)
assert.equal(profile.primaryColor, 0x112233)
assert.equal(profile.canUsePremiumProfileCustomization, true)
assert.equal(profile.canEditThemes, true)
assert.equal(profile.getPreviewBio().value, 'Hello')

const nitro = new ThemeProfile(bio, [0xaabbcc, 0xddeeff])
assert.deepEqual(nitro.getPreviewThemeColors(), [0xaabbcc, 0xddeeff])
assert.equal(nitro.primaryColor, 0xaabbcc)

const accentOnly = new ThemeProfile(bio)
accentOnly.accentColor = 0x123456
assert.equal(accentOnly.primaryColor, 0x112233)

for (const cleanup of cleanups) cleanup()
assert.equal(profile.getPreviewThemeColors(), null)
assert.equal(profile.hasThemeColors(), false)

console.log('Fake Profile Themes mock runtime: OK')
