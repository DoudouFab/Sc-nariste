import React, { createContext, useCallback, useContext, useMemo, useRef } from 'react';
import { GameSystem } from '../types/chroniques';
import { getDatabaseForSystem, SystemCatalogBundle } from '../data/coDatabase';

interface GameSystemContextValue {
  gameSystem: GameSystem;
  setGameSystem: (sys: GameSystem) => void;
  isCoc: boolean;
  isHp: boolean;
  db: SystemCatalogBundle;
}

const defaultDb = getDatabaseForSystem('cof');

const GameSystemContext = createContext<GameSystemContextValue>({
  gameSystem: 'cof',
  setGameSystem: () => {},
  isCoc: false,
  isHp: false,
  db: defaultDb,
});

interface GameSystemProviderProps {
  gameSystem: GameSystem;
  setGameSystem: (sys: GameSystem) => void;
  children: React.ReactNode;
}

export const GameSystemProvider: React.FC<GameSystemProviderProps> = ({
  gameSystem,
  setGameSystem,
  children,
}) => {
  const setGameSystemRef = useRef(setGameSystem);
  setGameSystemRef.current = setGameSystem;

  const stableSetGameSystem = useCallback((sys: GameSystem) => {
    setGameSystemRef.current(sys);
  }, []);

  const db = useMemo(() => getDatabaseForSystem(gameSystem), [gameSystem]);

  const value = useMemo<GameSystemContextValue>(() => {
    return {
      gameSystem,
      setGameSystem: stableSetGameSystem,
      isCoc: gameSystem === 'coc',
      isHp: gameSystem === 'hp',
      db,
    };
  }, [gameSystem, stableSetGameSystem, db]);

  return (
    <GameSystemContext.Provider value={value}>
      {children}
    </GameSystemContext.Provider>
  );
};

export function useGameSystem(): GameSystemContextValue {
  return useContext(GameSystemContext);
}
