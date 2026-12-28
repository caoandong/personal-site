'use client'

import { useSyncExternalStore } from 'react'
import type { Setup } from './guide'

/** Which computer and which agent somebody has, and how far they are. It stays in their browser. */
export interface State extends Setup {
  /** the keys of the steps that are done */
  readonly done: readonly string[]
}

const KEY = 'head-recorder-guide'
const START: State = { os: 'win', tool: 'trae', done: [] }
const TOOLS = ['trae', 'claude', 'codex', 'other']

let state: State | undefined
const listeners = new Set<() => void>()

const read = (): State => {
  if (state) return state
  let saved: Partial<State> = {}
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}
  } catch {
    // a browser that keeps nothing, or something that is not ours
  }
  const { os, tool, done } = saved
  state = {
    os:
      os === 'win' || os === 'mac'
        ? os
        : navigator.platform.startsWith('Mac')
          ? 'mac'
          : START.os,
    tool: tool && TOOLS.includes(tool) ? tool : START.tool,
    done: Array.isArray(done)
      ? done.filter((key) => typeof key === 'string')
      : START.done,
  }
  return state
}

export function change(next: Partial<State>) {
  state = { ...read(), ...next }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // it is kept until the page is closed
  }
  listeners.forEach((tell) => tell())
}

export const mark = (key: string, done: boolean) => {
  const others = read().done.filter((other) => other !== key)
  change({ done: done ? [...others, key] : others })
}

const listen = (tell: () => void) => {
  listeners.add(tell)
  return () => void listeners.delete(tell)
}

export const useGuide = (): State =>
  useSyncExternalStore(listen, read, () => START)
