import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { NavLink } from 'react-router-dom';
import { ArrowRight, ArrowLeft, RefreshCw } from 'lucide-react';
import { clsx } from 'clsx';
import { getActiveProfile, createProfile, updateProfile } from '../db';
import type { TrainerProfile } from '../db';

const ATTR_LABELS: Record<keyof TrainerProfile['attributes'], string> = {
  fue: 'FUE', des: 'DES', con: 'CON', int: 'INT', sab: 'SAB', car: 'CAR'
};

const ATTR_FULL: Record<keyof TrainerProfile['attributes'], string> = {
  fue: 'Fuerza', des: 'Destreza', con: 'Constitución', int: 'Inteligencia', sab: 'Sabiduría', car: 'Carisma'
};

const CLASSES: Array<{ id: string; name: string; types: string[]; bonuses: TrainerProfile['attributes']; captureBonus: Record<string, number>; item: string }> = [
  { id: 'minero', name: 'Minero', types: ['Tierra', 'Acero'], bonuses: { fue: 2, des: -1, con: 1, int: 0, sab: 0, car: 0 }, captureBonus: { Tierra: 1, Acero: 1 }, item: 'Guía de piedras' },
  { id: 'herrero', name: 'Herrero', types: ['Fuego', 'Acero'], bonuses: { fue: 2, des: 0, con: 1, int: -1, sab: 0, car: 0 }, captureBonus: { Fuego: 1, Acero: 1 }, item: 'Martillo' },
  { id: 'cocinero', name: 'Cocinero', types: ['Planta', 'Fuego'], bonuses: { fue: 0, des: 0, con: 2, int: -1, sab: 1, car: 0 }, captureBonus: { Planta: 1, Fuego: 1 }, item: 'Utensilios' },
  { id: 'criador', name: 'Criador', types: ['Normal', 'Hada'], bonuses: { fue: -1, des: 0, con: 0, int: 0, sab: 2, car: 1 }, captureBonus: { Normal: 1, Hada: 1 }, item: 'Huevo suerte' },
  { id: 'vidente', name: 'Vidente', types: ['Psíquico', 'Fantasma'], bonuses: { fue: 0, des: 0, con: -1, int: 2, sab: 1, car: 0 }, captureBonus: { Psíquico: 1, Fantasma: 1 }, item: 'Bola de cristal' },
  { id: 'ladron', name: 'Ladrón', types: ['Siniestro', 'Veneno'], bonuses: { fue: 0, des: 2, con: -1, int: 1, sab: 0, car: 0 }, captureBonus: { Siniestro: 1, Veneno: 1 }, item: 'Ganzúa' },
  { id: 'alquimista', name: 'Alquimista', types: ['Veneno', 'Psíquico'], bonuses: { fue: -1, des: 0, con: 0, int: 2, sab: 1, car: 0 }, captureBonus: { Veneno: 1, Psíquico: 1 }, item: 'Kit alquimia' },
  { id: 'botanico', name: 'Botánico', types: ['Planta', 'Bicho'], bonuses: { fue: 0, des: -1, con: 0, int: 1, sab: 2, car: 0 }, captureBonus: { Planta: 1, Bicho: 1 }, item: 'Herbario' },
  { id: 'cazabichos', name: 'Cazabichos', types: ['Bicho', 'Volador'], bonuses: { fue: 1, des: 2, con: 0, int: -1, sab: 0, car: 0 }, captureBonus: { Bicho: 1, Volador: 1 }, item: 'Red' },
  { id: 'meteorologo', name: 'Meteorólogo', types: ['Agua', 'Eléctrico'], bonuses: { fue: 0, des: 1, con: -1, int: 2, sab: 0, car: 0 }, captureBonus: { Agua: 1, Eléctrico: 1 }, item: 'Barómetro' },
  { id: 'ingeniero', name: 'Ing. Hidráulico', types: ['Agua', 'Acero'], bonuses: { fue: 0, des: 0, con: 1, int: 2, sab: 0, car: -1 }, captureBonus: { Agua: 1, Acero: 1 }, item: 'Llave inglesa' },
  { id: 'pescador', name: 'Pescador', types: ['Agua', 'Hielo'], bonuses: { fue: 0, des: -1, con: 1, int: 0, sab: 2, car: 0 }, captureBonus: { Agua: 1, Hielo: 1 }, item: 'Caña' },
  { id: 'esquiador', name: 'Esquiador', types: ['Hielo', 'Volador'], bonuses: { fue: 0, des: 2, con: 1, int: -1, sab: 0, car: 0 }, captureBonus: { Hielo: 1, Volador: 1 }, item: 'Esquís' },
  { id: 'luchador', name: 'Luchador', types: ['Lucha', 'Roca'], bonuses: { fue: 2, des: 0, con: 1, int: -1, sab: 0, car: 0 }, captureBonus: { Lucha: 1, Roca: 1 }, item: 'Cinta negra' },
  { id: 'escalador', name: 'Escalador', types: ['Roca', 'Tierra'], bonuses: { fue: 2, des: 1, con: 0, int: 0, sab: -1, car: 0 }, captureBonus: { Roca: 1, Tierra: 1 }, item: 'Cuerda' },
  { id: 'dracologo', name: 'Dracólogo', types: ['Dragón', 'Fuego'], bonuses: { fue: 0, des: -1, con: 0, int: 2, sab: 0, car: 1 }, captureBonus: { Dragón: 1, Fuego: 1 }, item: 'Escama dragón' },
  { id: 'maestro', name: 'Maestro Pokémon', types: ['Cualquiera'], bonuses: { fue: 1, des: 1, con: -1, int: 0, sab: 0, car: 0 }, captureBonus: {}, item: 'Insignia' },
];

export function Profile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<TrainerProfile | null>(null);
  const [step, setStep] = useState(1); // 1: attrs, 2: class, 3: done
  const [attributes, setAttributes] = useState<TrainerProfile['attributes']>({ fue: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 });
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [name, setName] = useState('');
  const [rolling, setRolling] = useState(false);
  const [rollResults, setRollResults] = useState<Record<string, number[]>>({});

  // Cargar perfil existente
  useEffect(() => {
    getActiveProfile().then(p => {
      if (p) {
        setProfile(p);
        setAttributes(p.attributes);
        setSelectedClass(p.trainerClass || '');
        setName(p.name);
        setStep(3);
      }
    });
  }, []);

  const rollAll = async () => {
    setRolling(true);
    setRollResults({});
    // Animar
    for (let i = 0; i < 6; i++) {
      await new Promise(r => setTimeout(r, 100));
      const rolls = Array.from({ length: 4 }, () => Math.floor(Math.random() * 6) + 1);
      rolls.sort((a, b) => b - a);
      const total = rolls.slice(0, 3).reduce((a, b) => a + b, 0);
      const keys = ['fue', 'des', 'con', 'int', 'sab', 'car'] as const;
      const key = keys[i];
      setRollResults(prev => ({ ...prev, [key]: rolls }));
      setAttributes(prev => ({ ...prev, [key]: Math.min(total, 18) }));
    }
    setRolling(false);
  };

  const calcMod = (score: number) => Math.floor((score - 10) / 2);

  const handleNext = () => {
    if (step === 1) setStep(2);
    else if (step === 2 && selectedClass) {
      const classData = CLASSES.find(c => c.id === selectedClass)!;
      const finalAttrs = { ...attributes };
      Object.entries(classData.bonuses).forEach(([k, v]) => {
        finalAttrs[k as keyof typeof finalAttrs] = Math.min(20, finalAttrs[k as keyof typeof finalAttrs] + v);
      });
      const newProfile: TrainerProfile = {
        name,
        createdAt: new Date(),
        updatedAt: new Date(),
        attributes: finalAttrs,
        classBonuses: classData.bonuses,
        trainerClass: classData.id,
      };
      if (profile) {
        updateProfile({ ...profile, ...newProfile });
        navigate('/');
      } else {
        createProfile(name).then(p => {
          updateProfile({ ...p, ...newProfile });
          navigate('/');
        });
      }
    }
  };

  const handleBack = () => setStep(s => Math.max(1, s - 1));

  if (step === 3 && profile) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">{profile.name}</h1>
          <button onClick={() => { setStep(1); setProfile(null); }} className="text-pokemon-red hover:underline">
            Crear nuevo
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Atributos */}
          <div className="md:col-span-2 space-y-4">
            <h2 className="text-xl font-semibold text-gray-900">Atributos</h2>
            <div className="grid grid-cols-3 gap-3">
              {(['fue', 'des', 'con', 'int', 'sab', 'car'] as const).map(attr => (
                <div key={attr} className="bg-white p-4 rounded-xl border border-gray-200 text-center">
                  <div className="text-xs text-gray-500 uppercase tracking-wide">{ATTR_LABELS[attr]}</div>
                  <div className="text-3xl font-bold text-gray-900">{profile.attributes[attr]}</div>
                  <div className={clsx('text-lg font-semibold mt-1', calcMod(profile.attributes[attr]) >= 0 ? 'text-pokemon-green' : 'text-pokemon-red')}>
                    {calcMod(profile.attributes[attr]) >= 0 ? '+' : ''}{calcMod(profile.attributes[attr])}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">{ATTR_FULL[attr]}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Clase */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-900">Clase</h2>
            <div className="bg-white p-4 rounded-xl border border-gray-200">
              <div className="font-semibold text-gray-900">{CLASSES.find(c => c.id === profile.trainerClass)?.name || 'Ninguna'}</div>
              <div className="text-sm text-gray-600 mt-1">
                Tipos: {CLASSES.find(c => c.id === profile.trainerClass)?.types.join(', ') || '—'}
              </div>
              <div className="text-sm text-gray-600 mt-2">Bonos:</div>
              <div className="grid grid-cols-2 gap-1 text-xs mt-1">
                {Object.entries(CLASSES.find(c => c.id === profile.trainerClass)?.bonuses || {}).map(([k, v]) => (
                  <div key={k} className={clsx('px-2 py-1 rounded text-center', v > 0 ? 'bg-pokemon-green/10 text-pokemon-green' : v < 0 ? 'bg-pokemon-red/10 text-pokemon-red' : 'bg-gray-100')}>
                    {ATTR_LABELS[k as keyof typeof ATTR_LABELS]} {v > 0 ? '+' : ''}{v}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <NavLink to="/equipo" className="inline-flex items-center gap-2 bg-pokemon-red text-white px-8 py-3 rounded-xl font-semibold hover:bg-pokemon-red/90 transition-colors">
          <ArrowRight className="w-5 h-5" />
          Ir a mi Equipo
        </NavLink>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Progress */}
      <div className="flex items-center justify-between">
        {[1, 2, 3].map(s => (
          <div key={s} className="flex items-center gap-2">
            <div className={clsx('w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold', s <= step ? 'bg-pokemon-red text-white' : 'bg-gray-200 text-gray-500')}>
              {s}
            </div>
            {s < 3 && <div className={clsx('w-16 h-1 mx-2', s < step ? 'bg-pokemon-red' : 'bg-gray-200')} />}
          </div>
        ))}
      </div>

      {step === 1 && (
        <div className="space-y-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">Genera tus atributos</h1>
            <p className="text-gray-600 mt-1">4d6 descartando el menor, en orden: FUE, DES, CON, INT, SAB, CAR</p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {(['fue', 'des', 'con', 'int', 'sab', 'car'] as const).map(attr => {
              const rolls = rollResults[attr];
              const total = rolls ? rolls.slice(0, 3).reduce((a, b) => a + b, 0) : attributes[attr];
              return (
                <div key={attr} className={clsx('bg-white p-4 rounded-xl border-2 text-center', rolling ? 'border-pokemon-red/30' : 'border-gray-200')}>
                  <div className="text-xs text-gray-500 uppercase tracking-wide">{ATTR_LABELS[attr]}</div>
                  <div className="text-3xl font-bold text-gray-900 mt-1">{total}</div>
                  <div className="text-sm font-semibold text-pokemon-green mt-1">{calcMod(total) >= 0 ? '+' : ''}{calcMod(total)}</div>
                  {rolls && (
                    <div className="flex justify-center gap-1 mt-2">
                      {rolls.map((r, i) => (
                        <span key={i} className={clsx('w-6 h-6 rounded flex items-center justify-center text-xs font-bold', i < 3 ? 'bg-pokemon-green text-white' : 'bg-gray-100 text-gray-500 line-through')}>
                          {r}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex gap-3">
            <button onClick={rollAll} disabled={rolling} className="flex-1 bg-pokemon-red text-white py-3 rounded-xl font-semibold hover:bg-pokemon-red/90 disabled:opacity-50 flex items-center justify-center gap-2">
              <RefreshCw className={clsx('w-5 h-5', rolling && 'animate-spin')} />
              {rolling ? 'Tirando...' : 'Tirar 4d6×6'}
            </button>
            <button onClick={() => handleNext()} className="px-6 py-3 bg-pokemon-green text-white rounded-xl font-semibold hover:bg-pokemon-green/90 flex items-center gap-2">
              Continuar <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">Elige tu clase</h1>
            <p className="text-gray-600 mt-1">Da bonos a atributos, tipos de captura y un objeto inicial</p>
          </div>

          <input
            type="text"
            placeholder="Nombre de tu entrenador"
            value={name}
            onChange={e => setName(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pokemon-red focus:border-transparent text-lg"
            required
          />

          <div className="grid grid-cols-2 gap-3 max-h-96 overflow-y-auto">
            {CLASSES.map(c => (
              <button
                key={c.id}
                onClick={() => setSelectedClass(c.id)}
                className={clsx(
                  'p-4 rounded-xl border-2 text-left transition-all',
                  selectedClass === c.id
                    ? 'border-pokemon-red bg-pokemon-red/5'
                    : 'border-gray-200 hover:border-pokemon-red/50 hover:bg-gray-50'
                )}
              >
                <div className="font-semibold text-gray-900">{c.name}</div>
                <div className="text-xs text-gray-500 mt-1">Tipos: {c.types.join(', ')}</div>
                <div className="text-xs text-gray-500 mt-1">Objeto: {c.item}</div>
                <div className="flex gap-1 mt-2 flex-wrap">
                  {Object.entries(c.bonuses).map(([k, v]) => (
                    <span key={k} className={clsx('px-1.5 py-0.5 rounded text-xs', v > 0 ? 'bg-pokemon-green/10 text-pokemon-green' : v < 0 ? 'bg-pokemon-red/10 text-pokemon-red' : 'bg-gray-100')}>
                      {ATTR_LABELS[k as keyof typeof ATTR_LABELS]} {v > 0 ? '+' : ''}{v}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>

          <div className="flex gap-3">
            <button onClick={handleBack} className="flex-1 px-4 py-3 border border-gray-300 rounded-xl font-semibold hover:bg-gray-50 flex items-center justify-center gap-2">
              <ArrowLeft className="w-4 h-4" /> Volver
            </button>
            <button onClick={handleNext} disabled={!selectedClass || !name.trim()} className="flex-1 px-4 py-3 bg-pokemon-red text-white rounded-xl font-semibold hover:bg-pokemon-red/90 disabled:opacity-50 flex items-center justify-center gap-2">
              Crear entrenador <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}