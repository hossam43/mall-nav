import { buildExtrudedScene, getShopMeshes, filterByFloor } from './geoExtruder.js';
import { loadGeoJSON } from '../services/geoLoader.js';

const geojson = await loadGeoJSON();
buildExtrudedScene(scene, geojson);