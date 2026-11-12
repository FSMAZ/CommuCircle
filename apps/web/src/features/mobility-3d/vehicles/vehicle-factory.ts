import type { Template } from '../assets/asset-cache';
import type { VehicleType } from '../types';
import { PedestrianController } from '../pedestrian/pedestrian-controller';
import type { Rig } from './model-rig';
import { VehicleInstance } from './vehicle-instance';

export function createRig(template: Template, type: VehicleType): Rig {
  if (type === 'pedestrian') return new PedestrianController(template);
  return new VehicleInstance(template, type);
}
