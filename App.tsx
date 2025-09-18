/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import { StatusBar, StyleSheet, useColorScheme, View, Text, Pressable, Animated, Easing, Image } from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import React from 'react';

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <AppContent />
    </SafeAreaProvider>
  );
}

function AppContent() {
  const safeAreaInsets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <View style={{ paddingTop: safeAreaInsets.top, paddingBottom: safeAreaInsets.bottom, paddingLeft: safeAreaInsets.left, paddingRight: safeAreaInsets.right, flex: 1 }}>
        <TicTacToe />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default App;

type CellValue = 'X' | 'O' | null;

const WIN_LINES: number[][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function TicTacToe() {
  const [board, setBoard] = React.useState<CellValue[]>(Array(9).fill(null));
  const [xIsHuman, setXIsHuman] = React.useState(true);
  const [isXTurn, setIsXTurn] = React.useState(true);
  const [gameOver, setGameOver] = React.useState(false);
  const [winningLine, setWinningLine] = React.useState<number[] | null>(null);

  const cellScales = React.useRef(Array.from({ length: 9 }, () => new Animated.Value(1))).current;
  const prevBoardRef = React.useRef<CellValue[]>(board);
  const winAnim = React.useRef(new Animated.Value(0)).current;
  const confettiAnim = React.useRef(new Animated.Value(0)).current;

  const currentPlayer: 'X' | 'O' = isXTurn ? 'X' : 'O';
  const humanPlayer: 'X' | 'O' = xIsHuman ? 'X' : 'O';
  const aiPlayer: 'X' | 'O' = xIsHuman ? 'O' : 'X';

  const evaluation = React.useMemo(() => evaluateBoard(board), [board]);
  const winner = evaluation.winner;
  const isDraw = React.useMemo(() => board.every((c) => c !== null) && !winner, [board, winner]);

  React.useEffect(() => {
    // Animate any newly filled cells
    board.forEach((val, idx) => {
      if (val && prevBoardRef.current[idx] !== val) {
        cellScales[idx].setValue(0.7);
        Animated.spring(cellScales[idx], { toValue: 1, useNativeDriver: true, friction: 5, tension: 140 }).start();
      }
    });
    prevBoardRef.current = board;

    if (winner || isDraw) {
      setGameOver(true);
      if (winner) {
        setWinningLine(evaluation.line);
        Animated.sequence([
          Animated.timing(winAnim, { toValue: 1, duration: 650, useNativeDriver: true, easing: Easing.out(Easing.quad) }),
          Animated.timing(confettiAnim, { toValue: 1, duration: 1500, useNativeDriver: true, easing: Easing.linear }),
        ]).start();
      }
      return;
    }
    if (!gameOver && currentPlayer === aiPlayer) {
      const timeout = setTimeout(() => {
        const moveIndex = findBestMove(board, aiPlayer);
        if (moveIndex !== -1) {
          const next = board.slice();
          next[moveIndex] = aiPlayer;
          const terminal = evaluateBoard(next).winner !== null || (next.every((c) => c !== null) && !evaluateBoard(next).winner);
          setBoard(next);
          if (!terminal) {
            setIsXTurn((prev) => !prev);
          }
        }
      }, 250);
      return () => clearTimeout(timeout);
    }
  }, [board, currentPlayer, aiPlayer, isDraw, isXTurn, winner, gameOver]);

  function handleCellPress(index: number) {
    if (gameOver || board[index] !== null) return;
    if (currentPlayer !== humanPlayer) return;
    const next = board.slice();
    next[index] = humanPlayer;
    const terminal = evaluateBoard(next).winner !== null || (next.every((c) => c !== null) && !evaluateBoard(next).winner);
    setBoard(next);
    if (!terminal) {
      setIsXTurn((prev) => !prev);
    }
  }

  function handleRestart() {
    setBoard(Array(9).fill(null));
    setGameOver(false);
    setIsXTurn(true);
    setWinningLine(null);
    winAnim.setValue(0);
    confettiAnim.setValue(0);
  }

  function handleToggleFirstPlayer() {
    // Toggle who is human as X or O and restart
    const nextXIsHuman = !xIsHuman;
    setXIsHuman(nextXIsHuman);
    const empty = Array<CellValue>(9).fill(null);
    setBoard(empty);
    setGameOver(false);
    // Always reset to X's turn; the effect will make the first move if AI is X
    setIsXTurn(true);
    setWinningLine(null);
    winAnim.setValue(0);
    confettiAnim.setValue(0);
  }

  return (
    <View style={gameStyles.wrapper}>
      <View style={gameStyles.headerCard}>
        <Image
          source={require('./android/src/assets/design tic tac.jpg')}
          resizeMode="cover"
          style={gameStyles.heroImage}
        />
        <Text style={gameStyles.title}>Neon Tic-Tac-Toe</Text>
      </View>
      <Text style={gameStyles.subtitle}>
        {winner
          ? `Winner: ${winner}`
          : isDraw
          ? 'Draw'
          : `Turn: ${currentPlayer} (${currentPlayer === humanPlayer ? 'You' : 'AI'})`}
      </Text>
      <View style={gameStyles.boardShadow}>
        <View style={gameStyles.board}>
        {board.map((cell, idx) => (
          <Pressable
            key={idx}
            onPress={() => handleCellPress(idx)}
            style={({ pressed }) => [
              gameStyles.cell,
              pressed && currentPlayer === humanPlayer && !cell && !gameOver ? gameStyles.cellPressed : null,
            ]}
          >
            <Animated.View style={{ transform: [{ scale: cellScales[idx] }] }}>
              <Text style={[gameStyles.cellText, cell === 'X' ? gameStyles.xText : gameStyles.oText]}>
                {cell ?? ''}
              </Text>
            </Animated.View>
          </Pressable>
        ))}
        {winningLine ? (
          <Animated.View
            pointerEvents="none"
            style={[gameStyles.winLine, getWinLineStyle(winningLine), { opacity: winAnim }]}
          />
        ) : null}
        </View>
      </View>
      <View style={gameStyles.controlsRow}>
        <Pressable onPress={handleRestart} style={gameStyles.controlButton}>
          <Text style={gameStyles.controlText}>Restart</Text>
        </Pressable>
        <Pressable onPress={handleToggleFirstPlayer} style={gameStyles.controlButton}>
          <Text style={gameStyles.controlText}>{xIsHuman ? 'AI starts (X)' : 'You start (X)'}</Text>
        </Pressable>
      </View>
      <Text style={gameStyles.infoText}>You are {humanPlayer}. AI is {aiPlayer}.</Text>
      {winner ? <Confetti anim={confettiAnim} /> : null}
    </View>
  );
}

const gameStyles = StyleSheet.create({
  wrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: '#0a0b1e',
  },
  headerCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 16,
    backgroundColor: '#101233',
    shadowColor: '#ff1ad9',
    shadowOpacity: 0.4,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
    marginBottom: 10,
  },
  heroImage: {
    width: 160,
    height: 160,
    borderRadius: 18,
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
    color: '#ff2bd6',
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 16,
    color: '#c7c9ff',
  },
  boardShadow: {
    padding: 12,
    borderRadius: 22,
    backgroundColor: '#0f1130',
    shadowColor: '#f72585',
    shadowOpacity: 0.55,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 0 },
  },
  board: {
    width: 300,
    aspectRatio: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#14173d',
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#ff2bd6',
  },
  cell: {
    width: '33.3333%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2c2f66',
    backgroundColor: '#0c0f2b',
  },
  cellPressed: {
    backgroundColor: '#1b1f4d',
  },
  cellText: {
    fontSize: 56,
    fontWeight: '800',
    textShadowColor: '#000',
    textShadowRadius: 6,
  },
  xText: { color: '#18a0fb' },
  oText: { color: '#ffbb33' },
  controlsRow: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 12,
  },
  controlButton: {
    backgroundColor: '#1f1147',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ff2bd6',
    shadowColor: '#ff2bd6',
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  controlText: {
    color: '#ffd6f7',
    fontSize: 14,
    fontWeight: '600',
  },
  infoText: {
    marginTop: 8,
    fontSize: 12,
    color: '#8e93ff',
  },
  winLine: {
    position: 'absolute',
    height: 6,
    backgroundColor: '#ff2bd6',
    borderRadius: 6,
    shadowColor: '#ff2bd6',
    shadowOpacity: 0.9,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
  },
});

function evaluateBoard(b: CellValue[]): { winner: 'X' | 'O' | null; line: number[] | null } {
  for (const line of WIN_LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { winner: b[a], line } as { winner: 'X' | 'O'; line: number[] };
  }
  return { winner: null, line: null };
}

function getWinLineStyle(line: number[]) {
  // Responsive positions based on container size (300 width base scaled)
  const thickness = 6;
  const cell = 100; // base cell size for math, scaled by actual width
  const wrap: any = { position: 'absolute' };
  const key = line.slice().sort((a, b) => a - b).join(',');
  switch (key) {
    case '0,1,2': return { left: 0, right: 0, height: thickness, top: cell * 0.5 };
    case '3,4,5': return { left: 0, right: 0, height: thickness, top: cell * 1.5 };
    case '6,7,8': return { left: 0, right: 0, height: thickness, top: cell * 2.5 };
    case '0,3,6': return { top: 0, bottom: 0, width: thickness, left: cell * 0.5 };
    case '1,4,7': return { top: 0, bottom: 0, width: thickness, left: cell * 1.5 };
    case '2,5,8': return { top: 0, bottom: 0, width: thickness, left: cell * 2.5 };
    case '0,4,8': return { left: 0, right: 0, height: thickness, top: cell * 1.5, transform: [{ rotate: '45deg' }] };
    case '2,4,6': return { left: 0, right: 0, height: thickness, top: cell * 1.5, transform: [{ rotate: '-45deg' }] };
    default: return { width: 0, height: 0 };
  }
}

function findBestMove(b: CellValue[], player: 'X' | 'O'): number {
  let bestScore = -Infinity;
  let moveIndex = -1;
  for (let i = 0; i < 9; i++) {
    if (b[i] === null) {
      const next = b.slice();
      next[i] = player;
      const score = minimax(next, false, player, opponentOf(player), 0);
      if (score > bestScore) {
        bestScore = score;
        moveIndex = i;
      }
    }
  }
  return moveIndex;
}

function opponentOf(p: 'X' | 'O'): 'X' | 'O' {
  return p === 'X' ? 'O' : 'X';
}

function minimax(
  board: CellValue[],
  isMaximizing: boolean,
  maximizingPlayer: 'X' | 'O',
  minimizingPlayer: 'X' | 'O',
  depth: number
): number {
  const winner = evaluateBoard(board).winner;
  if (winner === maximizingPlayer) return 10 - depth;
  if (winner === minimizingPlayer) return depth - 10;
  if (board.every((c) => c !== null)) return 0;

  if (isMaximizing) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === null) {
        const next = board.slice();
        next[i] = maximizingPlayer;
        const score = minimax(next, false, maximizingPlayer, minimizingPlayer, depth + 1);
        if (score > best) best = score;
      }
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === null) {
        const next = board.slice();
        next[i] = minimizingPlayer;
        const score = minimax(next, true, maximizingPlayer, minimizingPlayer, depth + 1);
        if (score < best) best = score;
      }
    }
    return best;
  }
}

function Confetti({ anim }: { anim: Animated.Value }) {
  const pieces = React.useMemo(
    () => Array.from({ length: 24 }).map((_, i) => ({
      left: Math.random() * 300,
      delay: i * 30,
      size: 6 + Math.random() * 6,
      color: i % 3 === 0 ? '#ff2bd6' : i % 3 === 1 ? '#18a0fb' : '#ffbb33',
      rotation: (Math.random() * 2 - 1) * 1.2,
      startY: -20 - Math.random() * 40,
      endY: 320 + Math.random() * 20,
    })),
    []
  );
  return (
    <View style={{ width: 300, height: 0, overflow: 'visible' }} pointerEvents="none">
      {pieces.map((p, idx) => (
        <Animated.View
          key={idx}
          style={{
            position: 'absolute',
            left: p.left,
            top: anim.interpolate({ inputRange: [0, 1], outputRange: [p.startY, p.endY] }),
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            opacity: anim.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0.9] }),
            transform: [{ rotate: anim.interpolate({ inputRange: [0, 1], outputRange: ['0rad', `${p.rotation}rad`] }) }],
            borderRadius: 2,
          }}
        />
      ))}
    </View>
  );
}
