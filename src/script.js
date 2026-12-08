import Experience from 'core/Experience.js'
import { mountContinueKeycaps } from 'utils/keyboardControls.js'

mountContinueKeycaps()

const experience = new Experience(document.querySelector('canvas#webgl'))
