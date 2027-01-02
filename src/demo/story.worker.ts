/// <reference lib="webworker" />
import { demoStory } from './story'
postMessage(demoStory())
