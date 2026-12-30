// Utilities
import {
  computed,
  nextTick,
  onScopeDispose, reactive,
  resolveDynamicComponent,
  toRef,
} from 'vue'
import { deepEqual, getCurrentInstance, hasEvent, IN_BROWSER, isString, propsFactory } from '@/util'

// Types
import type { PropType, Ref, SetupContext } from 'vue'
import type {
  RouterLink as _RouterLink,
  useLink as _useLink,
  NavigationGuardReturn,
  RouteLocationNormalizedLoaded,
  RouteLocationRaw,
  Router,
} from 'vue-router'
import type { LinkProps, UseLink } from './router.types'
import type { EventProp } from '@/util'

export type { LinkProps }

export function useRoute (): Ref<RouteLocationNormalizedLoaded | undefined> {
  const vm = getCurrentInstance('useRoute')

  return computed(() => vm?.proxy?.$route)
}

export function useRouter (): Router | undefined {
  return getCurrentInstance('useRouter')?.proxy?.$router
}

export interface LinkListeners {
  onClick?: EventProp | undefined
  onClickOnce?: EventProp | undefined
}

export type { UseLink }

export function useLink (props: LinkProps & LinkListeners, attrs: SetupContext['attrs']): UseLink {
  // NuxtLink component name can be changed in nuxt config file, but we cannot access to that name
  // NuxtLink is not registered globally, and so we cannot use resolveDynamicComponent, the user
  // must register it globally (vuetify-nuxt-module will add an option to enable global registration)
  let RouterLink = resolveDynamicComponent('NuxtLink') as typeof _RouterLink | string
  if (typeof RouterLink === 'string' || !('useLink' in RouterLink)) {
    RouterLink = resolveDynamicComponent('RouterLink') as typeof _RouterLink | string
  }

  const isLink = toRef(() => !!(props.href || props.to))
  const isClickable = computed(() => {
    return isLink?.value || hasEvent(attrs, 'click') || hasEvent(props, 'click')
  })

  if (isString(RouterLink) || !('useLink' in RouterLink)) {
    const href = toRef(() => props.href)
    return {
      isLink,
      isRouterLink: toRef(() => false),
      isClickable,
      href,
      linkProps: reactive({ href }),
      route: toRef(() => undefined),
      navigate: toRef(() => undefined),
    }
  }

  // vue-router useLink `to` prop needs to be reactive and useLink will crash if undefined
  const routerLink = RouterLink.useLink({
    to: toRef(() => props.to || ''),
    replace: toRef(() => props.replace),
  })
  // Actual link needs to be undefined when to prop is not used
  const link = computed(() => props.to ? routerLink : undefined)
  const route = useRoute()
  const isActive = computed(() => {
    if (!link.value) return false
    // router still resolving initial navigation, according to posva:
    // - START_LOCATION has an empty matched array and its name is undefined (unlike 404 Not Page Found)
    // - if the router is still resolving the initial boot, we bypass the active check and returns
    //   isExactActive ?? false to prevent the flashing overlay on page refresh
    if (route.value && route.value.matched.length === 0 && route.value.name == null) {
      return link.value.isExactActive?.value ?? false
    }
    if (!props.exact) return link.value.isActive?.value ?? false
    if (!route.value) return link.value.isExactActive?.value ?? false

    return link.value.isExactActive?.value && deepEqual(link.value.route.value.query, route.value.query)
  })
  const href = computed(() => props.to ? link.value?.route.value.href : props.href)
  const isRouterLink = toRef(() => !!props.to)

  return {
    isLink,
    isRouterLink,
    isClickable,
    isActive,
    route: toRef(() => link.value?.route.value),
    navigate: toRef(() => link.value?.navigate),
    href,
    linkProps: reactive({
      href,
      'aria-current': toRef(() => isActive.value ? 'page' : undefined),
      'aria-disabled': toRef(() => props.disabled && isLink.value ? 'true' : undefined),
      tabindex: toRef(() => props.disabled && isLink.value ? '-1' : undefined),
    }),
  }
}

export const makeRouterProps = propsFactory({
  href: String,
  replace: Boolean,
  to: [String, Object] as PropType<RouteLocationRaw>,
  exact: Boolean,
}, 'router')

const backNavigations = new WeakMap<Router, { path?: string }>()

function getBackNavigation (router: Router) {
  const existing = backNavigations.get(router)
  if (existing) return existing

  const state: { path?: string } = {}
  backNavigations.set(router, state)

  router.options.history.listen(to => {
    state.path = router.resolve(to).fullPath
  })
  router.afterEach(() => { state.path = undefined })
  router.onError(() => { state.path = undefined })

  return state
}

export function useBackButton (router: Router | undefined, cb: () => NavigationGuardReturn) {
  let disposed = false
  const removers: (() => void)[] = []

  if (IN_BROWSER && router?.options?.history) {
    nextTick(() => {
      if (disposed) return

      const back = getBackNavigation(router)
      removers.push(
        router.beforeEach(to => {
          if (!back.path) return
          if (to.fullPath === back.path) return cb()
          // aborting a redirected Back leaves the URL out of sync, so close without blocking
          if (to.redirectedFrom?.fullPath === back.path) cb()
        }),
      )
    })
    onScopeDispose(() => {
      disposed = true
      removers.forEach(remove => remove())
    })
  }
}
