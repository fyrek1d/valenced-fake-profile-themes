import { lookupModule } from '@valenced/modules/finders'
import {
	createFilterGenerator,
	FilterScopes,
	withName,
} from '@valenced/modules/finders/filters'

/** The parts of Discord's `DisplayProfile` record this plugin reads. */
export interface DisplayProfile {
	userId?: string
	bio?: string | null
	themeColors?: number[] | null
	_userProfile?: { bio?: string | null; themeColors?: number[] | null }
	canUsePremiumProfileCustomization?: boolean
	canEditThemes?: boolean
	hasThemeColors?: () => boolean
	getPreviewThemeColors?: (pending?: unknown) => number[] | null | undefined
	getBannerURL?: (options: {
		canAnimate?: boolean
		size?: number
	}) => string | null
	getPreviewBio?: (pending?: unknown) => unknown
	hasPremiumCustomization?: () => boolean
}

export interface DisplayProfileModule {
	ctor: new (...args: never[]) => DisplayProfile
	id: number
	how: 'prototype' | 'name'
}

function prototypeOf(value: unknown): Record<string, unknown> | undefined {
	const candidate =
		value && typeof value === 'object' && 'default' in value
			? (value as { default: unknown }).default
			: value
	return candidate && typeof candidate === 'function'
		? (candidate as { prototype?: Record<string, unknown> }).prototype
		: undefined
}

export const DISPLAY_PROFILE_FILTER_KEY =
	'fyrek1d.displayProfile(getPreviewThemeColors,getBannerURL).v1'

/**
 * Finds the class by the methods on its prototype. This survives minification
 * and is the same anchor used by the mobile USRBG/FakeProfileThemes ports.
 */
export const withDisplayProfilePrototype = createFilterGenerator<[]>(
	(_args, _id, exports) => {
		const prototype = prototypeOf(exports)
		return (
			typeof prototype?.getPreviewThemeColors === 'function' &&
			typeof prototype.getBannerURL === 'function'
		)
	},
	() => DISPLAY_PROFILE_FILTER_KEY,
	FilterScopes.Initialized,
)

function isDisplayProfileCtor(
	candidate: unknown,
): candidate is DisplayProfileModule['ctor'] {
	if (typeof candidate !== 'function') return false
	const prototype = (candidate as DisplayProfileModule['ctor']).prototype
	return (
		typeof prototype?.getPreviewThemeColors === 'function' &&
		typeof prototype.getBannerURL === 'function'
	)
}

/**
 * Locates Discord's DisplayProfile. Tries the structural filter first, then
 * the class name. Returns `null` rather than guessing at another module.
 */
export function findDisplayProfile(): DisplayProfileModule | null {
	const [byPrototype, prototypeId] = lookupModule(
		withDisplayProfilePrototype(),
		{ cached: false },
	)

	if (isDisplayProfileCtor(byPrototype))
		return {
			ctor: byPrototype,
			id: prototypeId!,
			how: 'prototype',
		}

	const [byName, nameId] = lookupModule(withName('DisplayProfile'), {
		cached: false,
	})

	if (isDisplayProfileCtor(byName))
		return {
			ctor: byName,
			id: nameId!,
			how: 'name',
		}

	return null
}

/** Reads the raw bio from either the record or its backing profile. */
export function profileBio(profile: DisplayProfile): string | null | undefined {
	return profile.bio ?? profile._userProfile?.bio
}

/** Reads real Nitro colours from either the record or its backing profile. */
export function profileThemeColors(
	profile: DisplayProfile,
): number[] | null | undefined {
	return profile.themeColors ?? profile._userProfile?.themeColors
}
