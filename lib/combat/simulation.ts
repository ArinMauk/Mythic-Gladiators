import * as THREE from "three";
import { Actor } from "./actor";
import { Projectile } from "./projectile";
import { GameClass, Faction, Role, VisualEffect, FloatingText, Obstacle } from "./types";
import { getClassAbilities, Ability } from "./ability";
import enemiesData from "./data/enemies.json";

export interface DangerZone {
  id: string;
  position: THREE.Vector3;
  radius: number;
  duration: number;
  elapsed: number;
  damage: number;
  caster: Actor;
  vfxId?: string;
}

export class CombatSimulation {
  actors: Actor[] = [];
  projectiles: Projectile[] = [];
  dangerZones: DangerZone[] = [];
  floatingTexts: FloatingText[] = [];
  visualEffects: VisualEffect[] = [];
  obstacles: Obstacle[] = [];
  battleLog: string[] = ["The Battle Arena has loaded! Prepare yourselves!"];
  
  playerActor: Actor;
  bossActor: Actor;
  selectedLevel: "level-1" | "level-2";

  onLogUpdate: ((log: string[]) => void) | null = null;
  onFloatingTextSpawn?: (text: string, position: THREE.Vector3, color: string, isCrit: boolean) => void;
  onVisualEffectSpawn?: (type: string, position: THREE.Vector3, targetPosition: THREE.Vector3 | undefined, color: string, size: number, duration: number) => void;

  constructor(
    username: string,
    playerClass: GameClass,
    selectedLevel: "level-1" | "level-2" = "level-1",
    playerBodyVariant: "male" | "female" = "male"
  ) {
    this.selectedLevel = selectedLevel;

    // 1. Initialize Player
    const playerRole: Role = playerClass === "priest" ? "healer" : (playerClass === "warrior" || playerClass === "paladin" ? "tank" : "damage");
    this.playerActor = new Actor(
      "user", 
      username || "Hero", 
      playerClass, 
      "player", 
      playerRole, 
      new THREE.Vector3(0, 0, 15), 
      true,
      playerBodyVariant
    );
    this.actors.push(this.playerActor);

    // 2. Initialize Companions from enemies.json
    enemiesData.companions.forEach((comp) => {
      // If user is playing a priest, we can swap Dillan's class to shaman, or warrior to paladin, to have a nice diverse party
      let finalClass: GameClass = comp.class as GameClass;
      let finalRole: Role = comp.role as Role;
      if (comp.class === playerClass) {
        if (playerClass === "priest") {
          finalClass = "shaman";
          finalRole = "healer";
        } else if (playerClass === "warrior") {
          finalClass = "paladin";
          finalRole = "tank";
        } else if (playerClass === "mage") {
          finalClass = "warlock";
          finalRole = "damage";
        } else if (playerClass === "hunter") {
          finalClass = "rogue";
          finalRole = "damage";
        }
      }
      const initialPos = new THREE.Vector3(comp.pos.x, comp.pos.y, comp.pos.z);
      const compVariant: "male" | "female" = comp.name === "Lyra" || comp.name === "Aria" ? "female" : "male";
      this.actors.push(new Actor(comp.id, comp.name, finalClass, "player", finalRole, initialPos, false, compVariant));
    });

    // 3. Initialize Enemies based on selectedLevel from enemies.json
    const levelConf = (enemiesData.levels as any)[selectedLevel];
    if (!levelConf || !levelConf.enemies || levelConf.enemies.length === 0) {
      throw new Error(`Enemies configuration not found for level: ${selectedLevel}`);
    }

    // Initialize Obstacles
    this.obstacles = [];
    if (levelConf.obstacles) {
      levelConf.obstacles.forEach((obs: any) => {
        this.obstacles.push({
          id: obs.id,
          type: obs.type,
          position: new THREE.Vector3(obs.x, 0, obs.z),
          radius: obs.radius,
          height: obs.height || 6
        });
      });
    }

    // Set first enemy as bossActor
    const firstEnemy = levelConf.enemies[0];
    const bossPos = new THREE.Vector3(firstEnemy.pos.x, firstEnemy.pos.y, firstEnemy.pos.z);
    this.bossActor = new Actor(
      firstEnemy.id,
      firstEnemy.name,
      firstEnemy.class as GameClass,
      "enemy",
      firstEnemy.role as Role,
      bossPos,
      false,
      "male",
      firstEnemy.visualId
    );
    if (firstEnemy.maxHealth) {
      this.bossActor.maxHealth = firstEnemy.maxHealth;
      this.bossActor.health = firstEnemy.maxHealth;
    }
    this.actors.push(this.bossActor);

    // Add any remaining enemies
    for (let i = 1; i < levelConf.enemies.length; i++) {
      const enemy = levelConf.enemies[i];
      const pos = new THREE.Vector3(enemy.pos.x, enemy.pos.y, enemy.pos.z);
      const actor = new Actor(enemy.id, enemy.name, enemy.class as GameClass, "enemy", enemy.role as Role, pos, false);
      if (enemy.maxHealth) {
        actor.maxHealth = enemy.maxHealth;
        actor.health = enemy.maxHealth;
      }
      this.actors.push(actor);
    }

    // Set Initial Targets
    if (selectedLevel === "level-1") {
      this.actors.forEach((a) => {
        if (a.faction === "player") {
          a.target = this.bossActor;
        } else {
          a.target = this.playerActor;
        }
      });
    } else {
      // Level 2 Initial Target Selection
      this.actors.forEach((a) => {
        if (a.faction === "player") {
          a.target = this.bossActor; // Players/companions target the Gladiator Captain first
        } else {
          a.target = this.playerActor; // Enemies default target the player
        }
      });
    }
  }

  log(msg: string) {
    this.battleLog.unshift(msg);
    if (this.battleLog.length > 50) {
      this.battleLog.pop();
    }
    if (this.onLogUpdate) {
      this.onLogUpdate([...this.battleLog]);
    }
  }

  spawnProjectile(config: { start: THREE.Vector3; target: Actor; speed: number; color: string; size: number; onHit: () => void; vfxId?: string }) {
    const id = "proj_" + Math.random().toString(36).substr(2, 9);
    const proj = new Projectile({
      id,
      start: config.start,
      target: config.target,
      speed: config.speed,
      color: config.color,
      size: config.size,
      onHit: config.onHit,
      vfxId: config.vfxId
    });
    this.projectiles.push(proj);
  }

  spawnDangerZone(position: THREE.Vector3, radius: number, duration: number, damage: number, caster: Actor, vfxId?: string) {
    const id = "zone_" + Math.random().toString(36).substr(2, 9);
    this.dangerZones.push({
      id,
      position: position.clone(),
      radius,
      duration,
      elapsed: 0,
      damage,
      caster,
      vfxId
    });
  }

  spawnFloatingText(text: string, position: THREE.Vector3, color: string, isCrit: boolean = false) {
    const id = "text_" + Math.random().toString(36).substr(2, 9);
    this.floatingTexts.push({
      id,
      text,
      position: position.clone(),
      color,
      isCrit,
      duration: 1.2,
      elapsed: 0
    });
    if (this.onFloatingTextSpawn) {
      this.onFloatingTextSpawn(text, position, color, isCrit);
    }
  }

  spawnVisualEffect(type: VisualEffect["type"], position: THREE.Vector3, targetPosition?: THREE.Vector3, color: string = "#ffffff", size: number = 1, duration: number = 0.5, vfxId?: string) {
    const id = "effect_" + Math.random().toString(36).substr(2, 9);
    this.visualEffects.push({
      id,
      type,
      position: position.clone(),
      targetPosition: targetPosition?.clone(),
      color,
      size,
      duration,
      elapsed: 0,
      vfxId
    });
    if (this.onVisualEffectSpawn) {
      this.onVisualEffectSpawn(type, position, targetPosition, color, size, duration);
    }
  }

  update(deltaTime: number) {
    // 1. Update Actors
    this.actors.forEach((actor) => {
      actor.update(deltaTime, this.bossActor);
      this.resolveCollisions(actor);
    });

    // Clean up dead actors (except player & boss, which stay for victory/defeat handling)
    // Actually, keep them but they stay in 'die' state.

    // 2. Update Projectiles
    this.projectiles.forEach((proj) => proj.update(deltaTime, this));
    this.projectiles = this.projectiles.filter((proj) => !proj.isDead);

    // 3. Update Danger Zones (tick damage)
    const activeZones: DangerZone[] = [];
    this.dangerZones.forEach((zone) => {
      zone.elapsed += deltaTime;
      
      // Damage players inside the zone periodically (e.g. at 2s and at end of zone, or every tick)
      // Tick damage: every 1 second.
      const previousSec = Math.floor(zone.elapsed - deltaTime);
      const currentSec = Math.floor(zone.elapsed);
      if (currentSec > previousSec && zone.elapsed < zone.duration) {
        // Find actors inside the zone radius
        this.actors.forEach((actor) => {
          if (actor.faction === "player" && actor.health > 0) {
            const dist = actor.position.distanceTo(zone.position);
            if (dist <= zone.radius) {
              const dmgDealt = actor.takeDamage(Math.floor(zone.damage / zone.duration), zone.caster, "fire");
              if (dmgDealt > 0) {
                this.log(`${actor.name} takes ${dmgDealt} Fire damage from Rain of Fire!`);
                this.spawnFloatingText(`${dmgDealt}`, actor.position.clone().add(new THREE.Vector3(0, 1.2, 0)), "#ef4444");
              }
            }
          }
        });
      }

      if (zone.elapsed >= zone.duration) {
        // Culmination impact VFX on meteor impact at ground
        this.spawnVisualEffect(
          "damage_burst",
          zone.position,
          undefined,
          "#f97316",
          zone.radius,
          0.7,
          zone.vfxId || "boss_rain_of_fire"
        );
      } else {
        activeZones.push(zone);
      }
    });
    this.dangerZones = activeZones;

    // 4. Update Floating Texts
    this.floatingTexts.forEach((ft) => {
      ft.elapsed += deltaTime;
      // Animate text upwards slightly
      ft.position.y += deltaTime * 0.8;
    });
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.elapsed < ft.duration);

    // 5. Update Visual Effects
    this.visualEffects.forEach((eff) => {
      eff.elapsed += deltaTime;
    });
    this.visualEffects = this.visualEffects.filter((eff) => eff.elapsed < eff.duration);

    // 6. NPC AI Logic (Companions and Enemy Gladiators that aren't the boss/captain)
    this.actors.forEach((actor) => {
      if (actor.health > 0) {
        if (actor.faction === "player" && !actor.isUser) {
          this.runNPCAI(actor, deltaTime);
        } else if (actor.faction === "enemy" && actor.id !== this.bossActor.id) {
          this.runNPCAI(actor, deltaTime);
        }
      }
    });

    // 7. Boss/Gladiator Captain AI Logic
    if (this.bossActor.health > 0) {
      this.runBossAI(deltaTime);
    }
  }

  runNPCAI(actor: Actor, deltaTime: number) {
    if (actor.isCasting) return; // Wait for current cast to finish

    // Find all alive friendly targets (same faction)
    const friendlyParty = this.actors.filter((a) => a.faction === actor.faction && a.health > 0);
    // Find all alive hostile targets (opposite faction)
    const hostileEnemies = this.actors.filter((a) => a.faction !== actor.faction && a.health > 0);
    
    if (hostileEnemies.length === 0) {
      actor.velocity.set(0, 0, 0);
      return; // No enemies left, stand idle
    }

    // AIs get a list of class abilities
    const abilities = getClassAbilities(actor.class);
    if (abilities.length === 0) return;

    // Acquiring / validating current target
    let currentTarget = actor.target;
    if (!currentTarget || currentTarget.health <= 0 || currentTarget.faction === actor.faction) {
      // Default to the closest hostile enemy
      let closestHostile = hostileEnemies[0];
      let closestDist = actor.position.distanceTo(closestHostile.position);
      hostileEnemies.forEach((h) => {
        const dist = actor.position.distanceTo(h.position);
        if (dist < closestDist) {
          closestDist = dist;
          closestHostile = h;
        }
      });
      currentTarget = closestHostile;
      actor.target = currentTarget;
    }

    // AI Healer Priority (flash heal lowest HP teammate under 80%)
    if (actor.role === "healer") {
      let lowestHealthFriendly = friendlyParty[0];
      friendlyParty.forEach((m) => {
        if (m.health / m.maxHealth < lowestHealthFriendly.health / lowestHealthFriendly.maxHealth) {
          lowestHealthFriendly = m;
        }
      });

      const lowestHpRatio = lowestHealthFriendly.health / lowestHealthFriendly.maxHealth;

      if (lowestHpRatio < 0.8) {
        actor.target = lowestHealthFriendly;
        const healSpell = abilities.find((ab) => !ab.requiresHostile && (ab.id.includes("heal") || ab.id.includes("surge") || ab.id.includes("light")));
        if (healSpell && healSpell.canCast(actor, lowestHealthFriendly, this)) {
          const dist = actor.position.distanceTo(lowestHealthFriendly.position);
          if (dist > healSpell.range) {
            this.moveTowards(actor, lowestHealthFriendly.position, healSpell.range - 2, deltaTime);
          } else {
            actor.velocity.set(0, 0, 0);
            healSpell.startCast(actor, lowestHealthFriendly, this);
          }
          return;
        }
      }
    }

    // Standard Combat Rotation
    // Target a hostile enemy
    if (!actor.target || actor.target.faction === actor.faction || actor.target.health <= 0) {
      let closestHostile = hostileEnemies[0];
      let closestDist = actor.position.distanceTo(closestHostile.position);
      hostileEnemies.forEach((h) => {
        const dist = actor.position.distanceTo(h.position);
        if (dist < closestDist) {
          closestDist = dist;
          closestHostile = h;
        }
      });
      actor.target = closestHostile;
    }

    const hostileTarget = actor.target;
    if (!hostileTarget || hostileTarget.health <= 0) return;

    // Find best damage spell that is off cooldown
    const dpsSpell = abilities.find((ab) => ab.requiresHostile);
    if (dpsSpell && dpsSpell.canCast(actor, hostileTarget, this)) {
      const dist = actor.position.distanceTo(hostileTarget.position);
      if (dist > dpsSpell.range) {
        this.moveTowards(actor, hostileTarget.position, dpsSpell.range - 2, deltaTime);
      } else {
        actor.velocity.set(0, 0, 0);
        dpsSpell.startCast(actor, hostileTarget, this);
      }
    } else {
      // If spell can't be cast, approach target based on role
      const dist = actor.position.distanceTo(hostileTarget.position);
      if (dist > 5 && actor.role === "tank") {
        this.moveTowards(actor, hostileTarget.position, 4, deltaTime);
      } else if (dist > 25 && actor.role === "damage") {
        this.moveTowards(actor, hostileTarget.position, 20, deltaTime);
      } else {
        actor.velocity.set(0, 0, 0);
        actor.yaw = Math.atan2(hostileTarget.position.x - actor.position.x, hostileTarget.position.z - actor.position.z);
      }
    }
  }

  runBossAI(deltaTime: number) {
    if (this.bossActor.isCasting) return;

    // 1. Target selection (Aggro / Threat)
    let bestTarget = this.playerActor;
    let highestThreat = -1;

    this.bossActor.threatMap.forEach((threat, actorId) => {
      const actor = this.actors.find((a) => a.id === actorId);
      if (actor && actor.health > 0 && threat > highestThreat) {
        highestThreat = threat;
        bestTarget = actor;
      }
    });

    // If no threat recorded yet, target closest alive player
    if (highestThreat <= 0 || bestTarget.health <= 0) {
      const alivePlayers = this.actors.filter((a) => a.faction === "player" && a.health > 0);
      if (alivePlayers.length === 0) return; // All players are dead, boss wins!
      
      let closestDist = Infinity;
      alivePlayers.forEach((p) => {
        const dist = this.bossActor.position.distanceTo(p.position);
        if (dist < closestDist) {
          closestDist = dist;
          bestTarget = p;
        }
      });
    }

    this.bossActor.target = bestTarget;

    // 2. Boss abilities decision
    const abilities = getClassAbilities("boss");
    const smash = abilities.find((ab) => ab.id === "boss_smash")!;
    const fireRain = abilities.find((ab) => ab.id === "boss_fire_rain")!;

    // Rain of fire check (cooldown-based)
    if (fireRain.canCast(this.bossActor, null, this)) {
      this.bossActor.velocity.set(0, 0, 0);
      fireRain.startCast(this.bossActor, null, this);
      return;
    }

    // Melee smash check
    if (smash.canCast(this.bossActor, bestTarget, this)) {
      const dist = this.bossActor.position.distanceTo(bestTarget.position);
      if (dist > smash.range) {
        // Move towards target
        this.moveTowards(this.bossActor, bestTarget.position, smash.range - 1.5, deltaTime);
      } else {
        // Stop and smash!
        this.bossActor.velocity.set(0, 0, 0);
        smash.startCast(this.bossActor, bestTarget, this);
      }
    } else {
      // Just move towards target if too far away
      const dist = this.bossActor.position.distanceTo(bestTarget.position);
      if (dist > smash.range - 1) {
        this.moveTowards(this.bossActor, bestTarget.position, smash.range - 1, deltaTime);
      } else {
        // Melee auto attack logic if spell on cooldown
        this.bossActor.velocity.set(0, 0, 0);
        this.bossActor.yaw = Math.atan2(bestTarget.position.x - this.bossActor.position.x, bestTarget.position.z - this.bossActor.position.z);
        
        // Pseudo auto-attack on cooldowns
        if (this.bossActor.getCooldown("auto_attack") <= 0) {
          this.bossActor.triggerCooldown("auto_attack", 2.0);
          this.bossActor.setAnimState("attack_melee", 0.4);
          const autoDmg = 15 + Math.floor(Math.random() * 10);
          const actualAuto = bestTarget.takeDamage(autoDmg, this.bossActor, "melee");
          this.log(`${this.bossActor.name} strikes ${bestTarget.name} for ${actualAuto} melee damage.`);
          this.spawnFloatingText(`${actualAuto}`, bestTarget.position.clone().add(new THREE.Vector3(0, 1.2, 0)), "#dc2626");
        }
      }
    }
  }

  moveTowards(actor: Actor, targetPos: THREE.Vector3, stopRange: number, deltaTime: number) {
    const dir = targetPos.clone().sub(actor.position);
    dir.y = 0; // maintain ground level
    const dist = dir.length();

    if (dist <= stopRange) {
      actor.velocity.set(0, 0, 0);
      actor.yaw = Math.atan2(dir.x, dir.z);
    } else {
      dir.normalize();
      actor.velocity.copy(dir).multiplyScalar(actor.stats.speed);
      actor.yaw = Math.atan2(dir.x, dir.z);
    }
  }

  resolveCollisions(actor: Actor) {
    if (actor.health <= 0) return;

    const actorRadius = actor.class === "boss" ? 1.5 : 0.6; // standard actor radius is 0.6, boss is 1.5

    this.obstacles.forEach((obs) => {
      // 2D collision detection (xz plane)
      const dx = actor.position.x - obs.position.x;
      const dz = actor.position.z - obs.position.z;
      const distance = Math.sqrt(dx * dx + dz * dz);
      const minDistance = obs.radius + actorRadius;

      if (distance < minDistance) {
        // Colliding! Push actor out
        const pushDist = minDistance - distance;
        
        // Handle overlap resolution
        if (distance === 0) {
          // Prevent divide-by-zero if somehow exactly at center
          actor.position.x += minDistance;
        } else {
          actor.position.x += (dx / distance) * pushDist;
          actor.position.z += (dz / distance) * pushDist;
        }
      }
    });
  }

  checkLineOfSight(posA: THREE.Vector3, posB: THREE.Vector3): boolean {
    // 2D line segment-to-circle intersection test for every pillar obstacle
    for (const obs of this.obstacles) {
      const ax = posA.x;
      const az = posA.z;
      const bx = posB.x;
      const bz = posB.z;
      const cx = obs.position.x;
      const cz = obs.position.z;
      const r = obs.radius;

      // Segment vector
      const vx = bx - ax;
      const vz = bz - az;

      // Vector from segment start to circle center
      const wx = cx - ax;
      const wz = cz - az;

      const segLenSq = vx * vx + vz * vz;
      if (segLenSq === 0) {
        // Point target: check distance from posA to obstacle center
        const distSq = wx * wx + wz * wz;
        if (distSq < r * r) return false;
        continue;
      }

      // Projection factor t (clamped to [0, 1])
      let t = (wx * vx + wz * vz) / segLenSq;
      t = Math.max(0, Math.min(1, t));

      // Closest point P on the segment to circle center
      const px = ax + t * vx;
      const pz = az + t * vz;

      // Distance from circle center to closest point P
      const dx = cx - px;
      const dz = cz - pz;
      const distSq = dx * dx + dz * dz;

      if (distSq < r * r) {
        // Intersection detected! Line of sight is blocked
        return false;
      }
    }
    return true;
  }
}
