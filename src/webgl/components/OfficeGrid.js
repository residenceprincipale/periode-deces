import { InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three/webgpu'
import Component from 'core/Component.js'

// Cubicle spacing (world units): the desk model is ~7 wide and ~2 deep, plus an aisle for the chair
const SPACING_X = 7.6
const SPACING_Z = 4.2
const COLUMNS = { from: -10, to: 10 } // wide screens see up to ±9 columns at the end of the zoom-out
const ROWS = { from: -17, to: 6 } // mostly behind the player's desk; farther rows are lost in the fog anyway
// Small detailed props (fan, phone: ~8k triangles a desk) only on the desks around yours: far away they're a few pixels
const DETAIL_RADIUS = { columns: 4, rowsBehind: 8 }
const FLOOR_COLOR = 0x6b6259

/**
 * Game-over reveal (T-204): your desk is one of hundreds of identical ones.
 * Copies every mesh of the given objects (desk, computer, fan, phone…) into one InstancedMesh each,
 * repeated on a grid around the player's desk (which stays the real one, in the middle).
 * Built lazily on the first game over; hidden the rest of the time.
 */
export default class OfficeGrid extends Component {
	/**
	 * @param {{ sources: import('three/webgpu').Object3D[], details?: import('three/webgpu').Object3D[], skip?: (mesh: Mesh) => boolean }} options
	 * `sources` are copied on every desk, `details` only near the player's desk (DETAIL_RADIUS).
	 */
	constructor({ sources, details = [], skip = () => false }) {
		super()
		this._sources = sources
		this._details = details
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
		const nearOffsets = []
		for (let row = ROWS.from; row <= ROWS.to; row++) {
			for (let column = COLUMNS.from; column <= COLUMNS.to; column++) {
				if (row === 0 && column === 0) continue // the real desk
				const offset = new Matrix4().makeTranslation(column * SPACING_X, 0, row * SPACING_Z)
				offsets.push(offset)
				if (Math.abs(column) <= DETAIL_RADIUS.columns && row >= -DETAIL_RADIUS.rowsBehind) nearOffsets.push(offset)
			}
		}

		this._instantiate(this._sources, offsets)
		this._instantiate(this._details, nearOffsets)

		const floor = new Mesh(
			new PlaneGeometry(SPACING_X * 60, SPACING_Z * 80),
			new MeshBasicMaterial({ color: FLOOR_COLOR }),
		)
		floor.rotation.x = -Math.PI / 2
		floor.position.y = -0.08
		this.add(floor)
	}

	/** One InstancedMesh per mesh of the sources, repeated at every offset */
	_instantiate(sources, offsets) {
		const matrix = new Matrix4()
		for (const source of sources) {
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
	}
}
