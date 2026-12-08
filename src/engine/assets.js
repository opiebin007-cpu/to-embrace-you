/**
 * Asset Store for embrace-runner (All 6 stages, defringed Ahe, Bosses, Obstacles & Sanctuary)
 */

const ASSET_VER = 'v5';

export class AssetStore {
  constructor() {
    this.images = new Map();
    this.pending = new Map();
  }

  get(key) {
    return this.images.get(key) || null;
  }

  load(key, src) {
    if (this.images.has(key)) return Promise.resolve(this.images.get(key));
    if (this.pending.has(key)) return this.pending.get(key);
    const p = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        this.images.set(key, img);
        this.pending.delete(key);
        resolve(img);
      };
      img.onerror = () => {
        this.pending.delete(key);
        resolve(null);
      };
      img.src = src;
    });
    this.pending.set(key, p);
    return p;
  }

  async preloadCore() {
    const core = [
      ['bg:forest', `./assets/bg/forest.webp?${ASSET_VER}`],
      ['bg:foliage', `./assets/bg/foliage.webp?${ASSET_VER}`],
      ['bg:embrace_end', `./assets/bg/embrace_end.webp?${ASSET_VER}`],
      ['sprite:ahe_run_0', `./assets/sprites/ahe_run_0.webp?${ASSET_VER}`],
      ['sprite:ahe_run_1', `./assets/sprites/ahe_run_1.webp?${ASSET_VER}`],
      ['sprite:ahe_run_2', `./assets/sprites/ahe_run_2.webp?${ASSET_VER}`],
      ['sprite:ahe_run_3', `./assets/sprites/ahe_run_3.webp?${ASSET_VER}`],
      ['sprite:ahe_jump', `./assets/sprites/ahe_jump.webp?${ASSET_VER}`],
      ['sprite:ahe_shield', `./assets/sprites/ahe_shield.webp?${ASSET_VER}`],
      ['sprite:ahe_slash', `./assets/sprites/ahe_slash.webp?${ASSET_VER}`],
      ['sprite:shield', `./assets/sprites/shield.webp?${ASSET_VER}`],
      ['sprite:baby', `./assets/sprites/baby.webp?${ASSET_VER}`],
      ['sprite:prop_geyser', `./assets/sprites/prop_geyser.webp?${ASSET_VER}`],
      ['sprite:prop_crimson_spike', `./assets/sprites/prop_crimson_spike.webp?${ASSET_VER}`],
      ['sprite:prop_caramel_drip', `./assets/sprites/prop_caramel_drip.webp?${ASSET_VER}`],
      ['sprite:prop_helix_platform', `./assets/sprites/prop_helix_platform.webp?${ASSET_VER}`],
      ['sprite:prop_crystal_float', `./assets/sprites/prop_crystal_float.webp?${ASSET_VER}`],
      ['sprite:prop_ice_mirror', `./assets/sprites/prop_ice_mirror.webp?${ASSET_VER}`],
      ['sprite:prop_warm_orb', `./assets/sprites/prop_warm_orb.webp?${ASSET_VER}`],
      ['sprite:proj_acid_glob', `./assets/sprites/proj_acid_glob.webp?${ASSET_VER}`],
      ['sprite:proj_crimson_disc', `./assets/sprites/proj_crimson_disc.webp?${ASSET_VER}`],
      ['sprite:proj_chalk_disc', `./assets/sprites/proj_chalk_disc.webp?${ASSET_VER}`],
      ['sprite:proj_caramel_glob', `./assets/sprites/proj_caramel_glob.webp?${ASSET_VER}`],
      ['sprite:proj_x_crystal', `./assets/sprites/proj_x_crystal.webp?${ASSET_VER}`],
      ['sprite:proj_mirror_shard', `./assets/sprites/proj_mirror_shard.webp?${ASSET_VER}`],
    ];
    await Promise.all(core.map(([k, s]) => this.load(k, s)));
  }

  async preloadStage(stageCfg) {
    const key = stageCfg.key;
    const boss = stageCfg.bossKey;
    const list = [
      [`bg:${key}`, `./assets/bg/${key}.webp?${ASSET_VER}`],
      [`sprite:${stageCfg.obstacleKey}`, `./assets/sprites/${stageCfg.obstacleKey}.webp?${ASSET_VER}`],
      [`sprite:${boss}_idle`, `./assets/sprites/${boss}_idle.webp?${ASSET_VER}`],
      [`sprite:${boss}_attack`, `./assets/sprites/${boss}_attack.webp?${ASSET_VER}`],
      [`sprite:${boss}_hurt`, `./assets/sprites/${boss}_hurt.webp?${ASSET_VER}`],
    ];
    await Promise.all(list.map(([k, s]) => this.load(k, s)));
  }

  async preloadAllStages(stages) {
    await this.preloadCore();
    await Promise.all(stages.map((st) => this.preloadStage(st)));
  }
}
