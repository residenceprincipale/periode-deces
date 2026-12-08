import { InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three/webgpu'
import Component from 'core/Component.js'

// Cubicle spacing (world units): the desk model is ~7 wide and ~2 deep, plus an aisle for the chair
const SPACING_X = 7.6
const SPACING_Z = 4.2
const COLUMNS = { from: -10, to: 10 }
const ROWS = { from: -22, to: 6 } // mostly behind the player's desk: the camera ends up above and behind
const FLOOR_COLOR = 0x6b6259

/**
 * Game-over reveal (T-204): your desk is one of hundreds of identical ones.
 * Copies every mesh of the given objects (desk, computer, fan, phone…) into one InstancedMesh each,
 * repeated on a grid around the player's desk (which stays the real one, in the middle).
 * Built lazily on the first game over; hidden the rest of the time.
 */
export default class OfficeGrid extends Component {
	/**
	 * @param {{ sources: import('three/webgpu').Object3D[], skip?: (mesh: Mesh) => boolean }} options
	 */
	constructor({ sources, skip = () => false }) {
		super()
		this._sources = sources
		this._skip = skip
		this._built = false
		this.visible = false
	}

	show() {
		if (!this._built) this._build()
		this.visible = true
	}

	hide() {
		this.visible = false
	}

	_build() {
		this._built = true

		const offsets = []
		for (let row = ROWS.from; row <= ROWS.to; row++) {
			for (let column = COLUMNS.from; column <= COLUMNS.to; column++) {
				if (row === 0 && column === 0) continue // the real desk
				offsets.push(new Matrix4().makeTranslation(column * SPACING_X, 0, row * SPACING_Z))
			}
		}

		const matrix = new Matrix4()
		for (const source of this._sources) {
			source.updateMatrixWorld(true)
			source.traverse((child) => {
				if (!child.isMesh || !child.visible || this._skip(child)) return // invisible = helpers (fan grab zone)
				const instanced = new InstancedMesh(child.geometry, child.material, offsets.length)
				offsets.forEach((offset, i) => instanced.setMatrixAt(i, matrix.multiplyMatrices(offset, child.matrixWorld)))
				instanced.instanceMatrix.needsUpdate = true
				instanced.frustumCulled = false
				this.add(instanced)
			})
		}

		const floor = new Mesh(
			new PlaneGeometry(SPACING_X * 60, SPACING_Z * 80),
			new MeshBasicMaterial({ color: FLOOR_COLOR }),
		)
		floor.rotation.x = -Math.PI / 2
		floor.position.y = -0.08
		this.add(floor)
	}
}
