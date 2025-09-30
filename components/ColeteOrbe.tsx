import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Dimensions, Text, Button } from 'react-native';
import { Gyroscope } from 'expo-sensors';

const { width, height } = Dimensions.get('window');
const PLAYER_SIZE = 50;
const ORB_SIZE = 30;
const INITIAL_TIME = 30;

// --- NOVA FUNÇÃO ---
// Gera uma quantidade específica de orbes, cada um com uma posição e um ID único.
const generateOrbs = (count) => {
  const newOrbs = [];
  for (let i = 0; i < count; i++) {
    newOrbs.push({
      id: Date.now() + i, // ID único para cada orbe
      x: Math.random() * (width - ORB_SIZE),
      y: Math.random() * (height - ORB_SIZE),
    });
  }
  return newOrbs;
};


export default function App() {
  // --- ESTADOS MODIFICADOS E NOVOS ---
  const [data, setData] = useState({ x: 0, y: 0, z: 0 });
  const [playerPosition, setPlayerPosition] = useState({ x: width / 2, y: height / 2 });
  // 'orbs' agora é um array para guardar múltiplos orbes
  const [orbs, setOrbs] = useState(() => generateOrbs(1));
  const [timer, setTimer] = useState(INITIAL_TIME);
  const [isGameOver, setIsGameOver] = useState(false);
  // Novo estado para contar o total de orbes coletados
  const [score, setScore] = useState(0);


  // Função para reiniciar o jogo
  const restartGame = () => {
    setPlayerPosition({ x: width / 2, y: height / 2 });
    setTimer(INITIAL_TIME);
    setIsGameOver(false);
    setScore(0);
    // Reinicia o jogo com apenas 1 orbe
    setOrbs(generateOrbs(1));
  };

  // Efeito para controlar a lógica do giroscópio
  useEffect(() => {
    Gyroscope.setUpdateInterval(16);
    const subscription = Gyroscope.addListener(gyroscopeData => {
      if (!isGameOver) {
        setData(gyroscopeData);
      }
    });
    return () => subscription.remove();
  }, [isGameOver]);


  // Efeito para controlar o Timer
  useEffect(() => {
    if (isGameOver) return;
    const interval = setInterval(() => {
      setTimer(prevTime => {
        if (prevTime <= 1) {
          clearInterval(interval);
          setIsGameOver(true);
          return 0;
        }
        return prevTime - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isGameOver]);

  // Efeito para controlar o movimento do jogador
  useEffect(() => {
    if (isGameOver) return;
    let newX = playerPosition.x - data.y * 10;
    let newY = playerPosition.y - data.x * 10;
    if (newX < 0) newX = 0;
    if (newX > width - PLAYER_SIZE) newX = width - PLAYER_SIZE;
    if (newY < 0) newY = 0;
    if (newY > height - PLAYER_SIZE) newY = height - PLAYER_SIZE;
    setPlayerPosition({ x: newX, y: newY });
  }, [data]);

  // --- LÓGICA DE COLISÃO MODIFICADA ---
  // Efeito para detectar colisão com qualquer um dos orbes na tela
  useEffect(() => {
    if (isGameOver) return;

    const playerCenterX = playerPosition.x + PLAYER_SIZE / 2;
    const playerCenterY = playerPosition.y + PLAYER_SIZE / 2;

    // Itera sobre todos os orbes para verificar a colisão
    orbs.forEach(orb => {
      const orbCenterX = orb.x + ORB_SIZE / 2;
      const orbCenterY = orb.y + ORB_SIZE / 2;
      const dx = playerCenterX - orbCenterX;
      const dy = playerCenterY - orbCenterY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < (PLAYER_SIZE / 2) + (ORB_SIZE / 2)) {
        // Remove o orbe coletado do array
        setOrbs(prevOrbs => prevOrbs.filter(o => o.id !== orb.id));
        // Incrementa a pontuação
        setScore(prevScore => prevScore + 1);
      }
    });
  }, [playerPosition, orbs]); // Depende da posição do jogador e do array de orbes


  // --- NOVA FUNCIONALIDADE ---
  // Efeito para verificar quando todos os orbes foram coletados
  useEffect(() => {
    // Se não houver mais orbes e o jogo não acabou...
    if (orbs.length === 0 && !isGameOver) {
      // 1. Adiciona o bônus de tempo
      setTimer(prevTime => prevTime + 3);

      // 2. Calcula quantos orbes devem aparecer na próxima rodada
      // A cada 5 orbes coletados, o nível aumenta
      const level = Math.floor(score / 5);
      const newOrbCount = 1 + level;

      // 3. Gera os novos orbes
      setOrbs(generateOrbs(newOrbCount));
    }
  }, [orbs]); // Este efeito roda sempre que o array 'orbs' for modificado


  // Se o jogo acabou, mostra a tela de "Game Over"
  if (isGameOver) {
    return (
      <View style={styles.gameOverContainer}>
        <Text style={styles.gameOverText}>Fim de Jogo!</Text>
        <Text style={styles.scoreText}>Orbes Coletados: {score}</Text>
        <Button title="Jogar Novamente" onPress={restartGame} color="coral" />
      </View>
    );
  }

  // Tela principal do jogo
  return (
    <View style={styles.container}>
      <Text style={styles.timerText}>Tempo: {timer}</Text>
      <Text style={styles.scoreText}>Coletados: {score}</Text>
      
      {/* --- RENDERIZAÇÃO MODIFICADA --- */}
      {/* Mapeia o array de orbes para renderizar cada um deles */}
      {orbs.map(orb => (
        <View
          key={orb.id} // 'key' é essencial para o React ao renderizar listas
          style={[
            styles.orb,
            {
              left: orb.x,
              top: orb.y,
            },
          ]}
        />
      ))}
      
      <View
        style={[
          styles.player,
          {
            left: playerPosition.x,
            top: playerPosition.y,
          },
        ]}
      />
    </View>
  );
}

// Adicionar e modificar os estilos
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#2c3e50',
  },
  timerText: {
    position: 'absolute',
    top: 60,
    left: 20,
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  scoreText: {
    position: 'absolute',
    top: 60,
    right: 20,
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  player: {
    position: 'absolute',
    width: PLAYER_SIZE,
    height: PLAYER_SIZE,
    borderRadius: PLAYER_SIZE / 2,
    backgroundColor: 'coral',
    borderWidth: 2,
    borderColor: '#fff',
  },
  orb: {
    position: 'absolute',
    width: ORB_SIZE,
    height: ORB_SIZE,
    borderRadius: ORB_SIZE / 2,
    backgroundColor: '#3498db',
    borderWidth: 2,
    borderColor: '#fff',
  },
  gameOverContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#2c3e50',
  },
  gameOverText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#ecf0f1',
    marginBottom: 20,
  },
});