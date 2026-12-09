import { Matrix4, Mesh } from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const _matrix = new Matrix4()

/**
 * Merge the static meshes of a model that share a material into one mesh each: fewer objects for three.js
 * to sort, update and draw every frame. Only for things that never move on their own.
 * Meshes with several materials, a mirrored transform, or matched by `keep` stay as they are.
 * @param {import('three/webgpu').Object3D} root
 * @param {{ keep?: (mesh: Mesh) => boolean }} options
 */
export function mergeStaticMeshes(root, { keep = () => false } = {}) {
	root.updateMatrixWorld(true)
	const toRoot = root.matrixWorld.clone().invert()

	const groups = new Map()
	root.traverse((child) => {
		if (!child.isMesh || child.isInstancedMesh || child.isBatchedMesh || Array.isArray(child.material) || keep(child))
			return
		if (child.matrixWorld.determinant() < 0) return // merging would flip its faces
		const { attributes, index } = child.geometry
		const key = `${child.material.uuid}|${Object.keys(attributes).sort().join(',')}|${!!index}`
		if (!groups.has(key)) groups.set(key, [])
		groups.get(key).push(child)
	})

	for (const meshes of groups.values()) {
		if (meshes.length < 2) continue
		const geometries = meshes.map((mesh) =>
			mesh.geometry.clone().applyMatrix4(_matrix.multiplyMatrices(toRoot, mesh.matrixWorld)),
		)
		const merged = mergeGeometries(geometries)
		if (!merged) continue

		const mesh = new Mesh(merged, meshes[0].material)
		mesh.name = `merged:${meshes.map((m) => m.name).join('+')}`
		meshes.forEach((m) => m.removeFromParent())
		root.add(mesh)
	}
}
