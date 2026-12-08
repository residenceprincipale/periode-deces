import Experience from 'core/Experience.js'
import { mountContinueKeycaps } from 'utils/keyboardControls.js'
import { mountUiScale } from 'utils/uiScale.js'

mountContinueKeycaps()
mountUiScale()

const experience = new Experience(document.querySelector('canvas#webgl'))
