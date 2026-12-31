import { useState, useEffect } from 'react';
import { Sword, Heart, Zap, Shield, Dice2 } from 'lucide-react';
import { clsx } from 'clsx';
import { getActiveProfile } from '../db';
import { db } from '../db';
import type { CombatLog, PokemonInTeam } from '../db';

interface Combatant {
  id: string;
  name: string;
  isPlayer: boolean;
  pokemon: PokemonInTeam | null;
  hp: { current: number; max: number };
  initiative: number;
  hasExtraTurn: boolean;
  conditions: string[];
}

export function Combat() {
  const [profile, setProfile] = useState<{ name: string; attributes: any } | null>(null);
  const [team, setTeam] = useState<PokemonInTeam[]>([]);
  const [combatants, setCombatants] = useState<Combatant[]>([]);
  const [logs, setLogs] = useState<CombatLog[]>([]);
  const [currentRound, setCurrentRound] = useState(1);
  const [currentTurn, setCurrentTurn] = useState(0);
  const [showSetup, setShowSetup] = useState(true);
  const [enemyName, setEnemyName] = useState('');
  const [enemyHP, setEnemyHP] = useState(50);
  const [enemyMaxHP, setEnemyMaxHP] = useState(50);
  const [enemyDefense, setEnemyDefense] = useState(10);
  const [enemyInitiative, setEnemyInitiative] = useState(10);
  const [selectedAttacker, setSelectedAttacker] = useState<string>('');
  const [selectedMove, setSelectedMove] = useState<{ id: string; name: string; category: 'physical' | 'special' | 'status'; type: string; pp: { current: number; max: number }; baseDamage: string; isSTAB: boolean; effect?: string } | null>(null);
  const [rollResult, setRollResult] = useState<number | null>(null);
  const [showRoll, setShowRoll] = useState(false);
  const [damage, setDamage] = useState(0);
  const [isCritical, setIsCritical] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      const profile = await getActiveProfile();
      const profileId = profile?.id || 1;
      if (profile) setProfile({ name: profile.name, attributes: profile.attributes });
      const t = await db.team.where('profileId').equals(profileId).toArray();
      setTeam(t);
      const l = await db.combatLog.where('profileId').equals(profileId).reverse().limit(50).toArray();
      setLogs(l.reverse());
    };
    loadData();
  }, []);

  const addLog = async (entry: Omit<CombatLog, 'id' | 'profileId' | 'timestamp'>) => {
    const profile = await getActiveProfile();
    const profileId = profile?.id || 1;
    const log: CombatLog = {
      ...entry,
      profileId,
      timestamp: new Date(),
    };
    await db.combatLog.add(log);
    setLogs(prev => [...prev, log]);
  };

  const rollD20 = () => Math.floor(Math.random() * 20) + 1;

  const startCombat = () => {
    if (!enemyName.trim()) return;

    const playerMon = team.find(m => m.isActive) || team[0];
    if (!playerMon) return;

    const playerInit = rollD20() + Math.floor((profile?.attributes?.des || 10 - 10) / 2);
    const enemyInit = enemyInitiative; // DM decide

    const newCombatants: Combatant[] = [
      {
        id: 'player',
        name: playerMon.name,
        isPlayer: true,
        pokemon: playerMon,
        hp: { ...playerMon.hp },
        initiative: playerInit,
        hasExtraTurn: playerInit >= 20,
        conditions: [],
      },
      {
        id: 'enemy',
        name: enemyName,
        isPlayer: false,
        pokemon: null,
        hp: { current: enemyHP, max: enemyMaxHP },
        initiative: enemyInit,
        hasExtraTurn: enemyInit >= 20,
        conditions: [],
      },
    ];

    // Ordenar por iniciativa
    newCombatants.sort((a, b) => b.initiative - a.initiative);

    setCombatants(newCombatants);
    setCurrentRound(1);
    setCurrentTurn(0);
    setShowSetup(false);
    setSelectedAttacker('player');

    addLog({
      round: 1,
      actor: 'system',
      action: 'Combate iniciado',
      details: `${playerMon.name} (Ini: ${playerInit}) vs ${enemyName} (Ini: ${enemyInit})`,
    });
  };

  const rollDamage = (diceStr: string): number => {
    // Parse "1d12" or "2d8+2d4" etc
    let total = 0;
    const parts = diceStr.split('+');
    for (const part of parts) {
      const match = part.match(/(\d+)d(\d+)/);
      if (match) {
        const count = parseInt(match[1]);
        const sides = parseInt(match[2]);
        for (let i = 0; i < count; i++) {
          total += Math.floor(Math.random() * sides) + 1;
        }
      }
    }
    return total;
  };

  const applyDamage = async () => {
    if (selectedAttacker === 'player') {
      const newHP = Math.max(0, enemyHP - damage);
      setEnemyHP(newHP);
      addLog({
        round: currentRound,
        actor: 'player',
        action: 'Daño aplicado',
        details: `${enemyName} recibe ${damage} daño (HP: ${newHP}/${enemyMaxHP})`,
      });
      if (newHP <= 0) {
        addLog({ round: currentRound, actor: 'system', action: 'Victoria', details: `${enemyName} ha sido debilitado!` });
      }
    } else {
      const attacker = combatants.find(c => c.id === 'player');
      if (attacker) {
        const newHP = Math.max(0, attacker.hp.current - damage);
        // Actualizar en DB
        const profile = await getActiveProfile();
        const profileId = profile?.id || 1;
        await db.team.where({ profileId, id: attacker.pokemon?.id }).modify({ hp: { ...attacker.hp, current: newHP } });
        setCombatants(prev => prev.map(c => c.id === 'player' ? { ...c, hp: { ...c.hp, current: newHP } } : c));
        addLog({
          round: currentRound,
          actor: 'enemy',
          action: 'Daño aplicado',
          details: `${attacker.name} recibe ${damage} daño (HP: ${newHP}/${attacker.hp.max})`,
        });
      }
    }
    setShowRoll(false);
    setRollResult(null);
    setDamage(0);
    setIsCritical(false);
    nextTurn();
  };

  const nextTurn = () => {
    if (combatants.length === 0) return;

    let nextTurnIdx = currentTurn + 1;
    let nextRound = currentRound;

    if (nextTurnIdx >= combatants.length) {
      nextTurnIdx = 0;
      nextRound++;
    }

    setCurrentTurn(nextTurnIdx);
    setCurrentRound(nextRound);

    // Check for extra turns
    const nextCombatant = combatants[nextTurnIdx];
    if (nextCombatant?.hasExtraTurn) {
      // Lógica de turno extra rotativo
      addLog({
        round: nextRound,
        actor: 'system',
        action: 'Turno extra',
        details: `${nextCombatant.name} tiene turno extra por iniciativa ≥20`,
      });
    }

    if (nextCombatant?.isPlayer) {
      setSelectedAttacker('player');
    }
  };

  const healPlayer = async (amount: number) => {
    const attacker = combatants.find(c => c.id === 'player');
    if (attacker) {
      const newHP = Math.min(attacker.hp.max, attacker.hp.current + amount);
      const profile = await getActiveProfile();
      const profileId = profile?.id || 1;
      await db.team.where({ profileId, id: attacker.pokemon?.id }).modify({ hp: { ...attacker.hp, current: newHP } });
      setCombatants(prev => prev.map(c => c.id === 'player' ? { ...c, hp: { ...c.hp, current: newHP } } : c));
      addLog({
        round: currentRound,
        actor: 'player',
        action: 'Curación',
        details: `${attacker.name} recupera ${amount} PS (${newHP}/${attacker.hp.max})`,
      });
    }
  };

  const rollInitiative = () => {
    const playerMon = team.find(m => m.isActive) || team[0];
    if (!playerMon || !profile) return;
    const roll = rollD20();
    const mod = Math.floor((profile.attributes.des - 10) / 2);
    const total = roll + mod;
    addLog({
      round: currentRound,
      actor: 'system',
      action: 'Iniciativa',
      details: `${playerMon.name}: ${roll} + ${mod} = ${total}`,
    });
    // Update combatant
    setCombatants(prev => prev.map(c => c.id === 'player' ? { ...c, initiative: total, hasExtraTurn: total >= 20 } : c));
  };

  if (showSetup) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-gray-900 text-center">Nuevo Combate</h1>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">Configurar enemigo</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <input
              type="text"
              placeholder="Nombre del enemigo"
              value={enemyName}
              onChange={e => setEnemyName(e.target.value)}
              className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pokemon-red"
            />
            <input
              type="number"
              placeholder="PS máximos"
              value={enemyMaxHP}
              onChange={e => { setEnemyMaxHP(parseInt(e.target.value) || 50); setEnemyHP(parseInt(e.target.value) || 50); }}
              className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pokemon-red"
            />
            <input
              type="number"
              placeholder="Defensa"
              value={enemyDefense}
              onChange={e => setEnemyDefense(parseInt(e.target.value) || 10)}
              className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pokemon-red"
            />
            <input
              type="number"
              placeholder="Iniciativa (DM)"
              value={enemyInitiative}
              onChange={e => setEnemyInitiative(parseInt(e.target.value) || 10)}
              className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pokemon-red"
            />
          </div>

          <div className="pt-4 border-t">
            <h3 className="font-semibold mb-2">Tu Pokémon activo</h3>
            <select
              value={selectedAttacker}
              onChange={e => setSelectedAttacker(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pokemon-red"
            >
              {team.map(m => (
                <option key={m.id} value={m.id}>{m.name} (Nv.{m.level}) - PS {m.hp.current}/{m.hp.max}</option>
              ))}
            </select>
          </div>

          <button onClick={startCombat} disabled={!enemyName.trim() || team.length === 0}
                  className="w-full bg-pokemon-red text-white py-4 rounded-xl font-semibold text-lg hover:bg-pokemon-red/90 disabled:opacity-50">
            <Sword className="w-5 h-5 inline mr-2" />
            Iniciar Combate
          </button>
        </div>
      </div>
    );
  }

  const currentCombatant = combatants[currentTurn];
  const isPlayerTurn = currentCombatant?.isPlayer;

  return (
    <div className="space-y-6">
      {/* Combat header */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Sword className="w-6 h-6 text-pokemon-red" />
            Combate - Ronda {currentRound}
          </h1>
          <div className="flex gap-2">
            <button onClick={rollInitiative} className="px-3 py-2 bg-pokemon-blue text-white rounded-xl text-sm hover:bg-pokemon-blue/90 flex items-center gap-1">
              <Dice2 className="w-4 h-4" /> Iniciativa
            </button>
            <button onClick={() => { setShowSetup(true); setCombatants([]); }} className="px-3 py-2 border border-gray-300 rounded-xl text-sm hover:bg-gray-50">
              Nuevo combate
            </button>
          </div>
        </div>

        {/* Initiative order */}
        <div className="mb-4 p-3 bg-gray-50 rounded-xl">
          <div className="font-semibold text-gray-700 mb-2">Orden de iniciativa</div>
          <div className="flex flex-wrap gap-2">
            {combatants.map((c, i) => (
              <span key={c.id} className={clsx(
                'px-3 py-1 rounded-full text-sm font-medium',
                i === currentTurn ? 'ring-2 ring-pokemon-red' : '',
                c.isPlayer ? 'bg-pokemon-blue/10 text-pokemon-blue' : 'bg-pokemon-red/10 text-pokemon-red'
              )}>
                {i + 1}. {c.name} (Ini: {c.initiative}){c.hasExtraTurn ? ' ⚡' : ''}
              </span>
            ))}
          </div>
        </div>

        {/* Combatants HP */}
        <div className="grid md:grid-cols-2 gap-4">
          {combatants.map(c => (
            <div key={c.id} className={clsx('p-4 rounded-xl', c.isPlayer ? 'bg-pokemon-blue/5 border-pokemon-blue' : 'bg-pokemon-red/5 border-pokemon-red', 'border-2')}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-lg">{c.name}</span>
                {c.hasExtraTurn && <span className="text-yellow-500">⚡ Turno extra</span>}
              </div>
              <div className="h-4 bg-gray-200 rounded-full overflow-hidden mb-1">
                <div className={clsx('h-full rounded-full', c.isPlayer ? 'bg-pokemon-blue' : 'bg-pokemon-red')}
                     style={{ width: `${(c.hp.current / c.hp.max) * 100}%` }} />
              </div>
              <div className="text-sm font-mono">{c.hp.current} / {c.hp.max} PS</div>
              {c.conditions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {c.conditions.map(cond => (
                    <span key={cond} className="px-2 py-0.5 bg-gray-200 text-gray-700 text-xs rounded-full">{cond}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Action panel */}
      {isPlayerTurn && currentCombatant?.pokemon && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-6">
          <h2 className="text-xl font-bold text-gray-900">Tu turno: {currentCombatant.name}</h2>

          {/* Movimientos */}
          <div>
            <h3 className="font-semibold mb-3">Movimientos</h3>
            {currentCombatant.pokemon.moves.length === 0 ? (
              <p className="text-gray-500">Sin movimientos. Edita en Equipo.</p>
            ) : (
              <div className="grid gap-2 md:grid-cols-2">
                {currentCombatant.pokemon.moves.map((move, mi) => (
                  <button
                    key={mi}
                    onClick={() => { setSelectedMove(move); setSelectedAttacker('player'); }}
                    className={clsx('p-4 rounded-xl border-2 text-left transition-all',
                      selectedMove?.name === move.name
                        ? 'border-pokemon-red bg-pokemon-red/5'
                        : 'border-gray-200 hover:border-pokemon-red/50')}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className={clsx('w-3 h-3 rounded', move.category === 'physical' ? 'bg-pokemon-red' : move.category === 'special' ? 'bg-pokemon-blue' : 'bg-pokemon-yellow')} />
                      <span className="font-medium">{move.name}</span>
                      {move.isSTAB && <span className="text-xs text-pokemon-yellow bg-pokemon-yellow/10 px-1.5 py-0.5 rounded">STAB</span>}
                    </div>
                    <div className="text-sm text-gray-500">{move.type} • {move.category}</div>
                    <div className="text-sm text-gray-500">{move.baseDamage} • PP {move.pp.current}/{move.pp.max}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Roll result */}
          {showRoll && rollResult !== null && (
            <div className={clsx('p-4 rounded-xl text-center text-xl font-bold', isCritical ? 'bg-pokemon-yellow/20 border-2 border-pokemon-yellow' : 'bg-gray-50')}>
              <div className="text-4xl font-bold text-pokemon-red mb-1">
                {isCritical ? '¡CRÍTICO!' : `d20: ${rollResult}`}
              </div>
              <div className="text-gray-600">{damage} daño</div>
              <div className="flex gap-3 justify-center mt-4">
                <button onClick={applyDamage} className="px-6 py-2 bg-pokemon-red text-white rounded-xl font-semibold hover:bg-pokemon-red/90">Aplicar</button>
                <button onClick={() => { setShowRoll(false); setRollResult(null); }} className="px-6 py-2 border border-gray-300 rounded-xl font-semibold hover:bg-gray-100">Cancelar</button>
              </div>
            </div>
          )}

          {/* Quick actions */}
          <div className="flex flex-wrap gap-3 pt-4 border-t">
            <button onClick={() => healPlayer(rollDamage('1d8') + Math.floor(((profile?.attributes?.sab || 10) - 10) / 2))} className="px-4 py-2 bg-pokemon-green text-white rounded-xl hover:bg-pokemon-green/90 flex items-center gap-2">
              <Heart className="w-4 h-4" /> Recargar (Sab)
            </button>
            <button onClick={() => healPlayer(20)} className="px-4 py-2 bg-pokemon-blue text-white rounded-xl hover:bg-pokemon-blue/90 flex items-center gap-2">
              <Zap className="w-4 h-4" /> Poción (+20)
            </button>
            <button onClick={() => healPlayer(40)} className="px-4 py-2 bg-pokemon-purple text-white rounded-xl hover:bg-pokemon-purple/90 flex items-center gap-2">
              <Shield className="w-4 h-4" /> Superpoción (+40)
            </button>
            <button onClick={nextTurn} className="px-4 py-2 border border-gray-300 rounded-xl hover:bg-gray-50 flex items-center gap-2">
              Pasar turno
            </button>
          </div>
        </div>
      )}

      {/* Enemy turn indicator */}
      {!isPlayerTurn && currentCombatant && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 text-center">
          <div className="text-2xl font-bold text-pokemon-red mb-4">Turno del enemigo: {currentCombatant.name}</div>
          <p className="text-gray-600 mb-4">El DM decide la acción del enemigo.</p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => {
              // Enemy attacks player
              const roll = rollD20();
              setRollResult(roll);
              setShowRoll(true);
              setDamage(rollDamage('1d10'));
              setSelectedAttacker('enemy');
            }} className="px-6 py-3 bg-pokemon-red text-white rounded-xl font-semibold hover:bg-pokemon-red/90">
              Enemigo ataca
            </button>
            <button onClick={nextTurn} className="px-6 py-3 border border-gray-300 rounded-xl font-semibold hover:bg-gray-50">
              Pasar turno
            </button>
          </div>
        </div>
      )}

      {/* Combat log */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
        <div className="p-4 border-b flex justify-between items-center">
          <h3 className="font-semibold text-gray-900">Registro de combate</h3>
          <button onClick={async () => { await db.combatLog.where('profileId').equals(1).delete(); setLogs([]); }} className="text-xs text-pokemon-red hover:underline">Limpiar</button>
        </div>
        <div className="p-4 max-h-64 overflow-y-auto space-y-2">
          {logs.slice().reverse().map((log, i) => (
            <div key={i} className="text-sm text-gray-700 p-2 bg-gray-50 rounded border-l-2 border-pokemon-red/50">
              <span className="text-xs text-gray-500">R{log.round} </span>
              <span className="font-medium">{log.actor === 'player' ? '👤' : log.actor === 'enemy' ? '👹' : '⚙️'} {log.action}</span>
              <span className="text-gray-500 ml-2">{log.details}</span>
            </div>
          ))}
          {logs.length === 0 && <p className="text-gray-400 text-center py-8">Sin registros aún</p>}
        </div>
      </div>
    </div>
  );
}