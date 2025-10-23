'use client'

import { useState, useEffect } from 'react'
import { supabase, GameScore } from '@/lib/supabase'

type Player = 'X' | 'O'
type Square = Player | null

export default function Home() {
  const [board, setBoard] = useState<Square[]>(Array(9).fill(null))
  const [currentPlayer, setCurrentPlayer] = useState<Player>('X')
  const [winner, setWinner] = useState<string | null>(null)
  const [gameOver, setGameOver] = useState(false)
  const [playerXName, setPlayerXName] = useState('Player X')
  const [playerOName, setPlayerOName] = useState('Player O')
  const [moveCount, setMoveCount] = useState(0)
  const [gameStartTime, setGameStartTime] = useState<number | null>(null)
  const [scores, setScores] = useState<GameScore[]>([])
  const [showScores, setShowScores] = useState(false)

  useEffect(() => {
    fetchScores()
  }, [])

  const fetchScores = async () => {
    if (!supabase) return

    const { data, error } = await supabase
      .from('game_scores')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10)

    if (data) {
      setScores(data)
    }
  }

  const checkWinner = (squares: Square[]): string | null => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
      [0, 4, 8], [2, 4, 6] // diagonals
    ]

    for (const [a, b, c] of lines) {
      if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
        return squares[a]
      }
    }

    if (squares.every(square => square !== null)) {
      return 'Draw'
    }

    return null
  }

  const saveScore = async (winnerPlayer: string, moves: number, duration: number | null) => {
    if (!supabase) return

    const { error } = await supabase
      .from('game_scores')
      .insert({
        player_name: playerXName,
        opponent_name: playerOName,
        winner: winnerPlayer,
        moves,
        duration_seconds: duration
      })

    if (!error) {
      fetchScores()
    }
  }

  const handleClick = (index: number) => {
    if (board[index] || gameOver) return

    if (!gameStartTime) {
      setGameStartTime(Date.now())
    }

    const newBoard = [...board]
    newBoard[index] = currentPlayer
    setBoard(newBoard)
    setMoveCount(moveCount + 1)

    const gameWinner = checkWinner(newBoard)
    if (gameWinner) {
      setWinner(gameWinner)
      setGameOver(true)

      const duration = gameStartTime ? Math.floor((Date.now() - gameStartTime) / 1000) : null
      saveScore(gameWinner, moveCount + 1, duration)
    } else {
      setCurrentPlayer(currentPlayer === 'X' ? 'O' : 'X')
    }
  }

  const resetGame = () => {
    setBoard(Array(9).fill(null))
    setCurrentPlayer('X')
    setWinner(null)
    setGameOver(false)
    setMoveCount(0)
    setGameStartTime(null)
  }

  const getSquareStyle = (value: Square) => {
    if (value === 'X') return 'text-blue-500'
    if (value === 'O') return 'text-red-500'
    return 'text-gray-400'
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-6xl w-full grid md:grid-cols-2 gap-8">
        {/* Game Section */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h1 className="text-4xl font-bold text-center mb-6 text-gray-800">
            Tic Tac Toe
          </h1>

          {/* Player Names */}
          <div className="mb-6 space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Player X Name
              </label>
              <input
                type="text"
                value={playerXName}
                onChange={(e) => setPlayerXName(e.target.value)}
                disabled={moveCount > 0}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Player O Name
              </label>
              <input
                type="text"
                value={playerOName}
                onChange={(e) => setPlayerOName(e.target.value)}
                disabled={moveCount > 0}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          {/* Game Status */}
          <div className="text-center mb-6">
            {!gameOver ? (
              <p className="text-xl font-semibold text-gray-700">
                Current Player: <span className={currentPlayer === 'X' ? 'text-blue-500' : 'text-red-500'}>
                  {currentPlayer === 'X' ? playerXName : playerOName} ({currentPlayer})
                </span>
              </p>
            ) : (
              <p className="text-2xl font-bold text-green-600">
                {winner === 'Draw' ? "It's a Draw!" : `${winner === 'X' ? playerXName : playerOName} Wins!`}
              </p>
            )}
          </div>

          {/* Game Board */}
          <div className="grid grid-cols-3 gap-3 mb-6 max-w-md mx-auto">
            {board.map((square, index) => (
              <button
                key={index}
                onClick={() => handleClick(index)}
                className={`aspect-square bg-gray-50 border-2 border-gray-300 rounded-xl text-6xl font-bold
                  hover:bg-gray-100 transition-all duration-200 transform hover:scale-105
                  ${square ? 'cursor-default' : 'cursor-pointer'}
                  ${gameOver ? 'cursor-not-allowed opacity-50' : ''}
                  ${getSquareStyle(square)}`}
                disabled={!!square || gameOver}
              >
                {square}
              </button>
            ))}
          </div>

          {/* Reset Button */}
          <button
            onClick={resetGame}
            className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white py-3 rounded-lg font-semibold
              hover:from-purple-600 hover:to-pink-600 transition-all duration-200 transform hover:scale-105 shadow-lg"
          >
            New Game
          </button>
        </div>

        {/* Scoreboard Section */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-3xl font-bold text-gray-800">Scoreboard</h2>
            <button
              onClick={() => {
                setShowScores(!showScores)
                if (!showScores) fetchScores()
              }}
              className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
            >
              {showScores ? 'Hide' : 'Show'}
            </button>
          </div>

          {showScores && (
            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {scores.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No games played yet</p>
              ) : (
                scores.map((score, index) => (
                  <div
                    key={score.id}
                    className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-lg border border-purple-200"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="font-semibold text-gray-800">
                        #{index + 1} - {score.player_name} vs {score.opponent_name}
                      </div>
                      <div className="text-sm text-gray-500">
                        {new Date(score.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="text-sm space-y-1">
                      <div>
                        <span className="font-medium">Winner:</span>{' '}
                        <span className={
                          score.winner === 'Draw'
                            ? 'text-gray-600'
                            : score.winner === 'X'
                            ? 'text-blue-600'
                            : 'text-red-600'
                        }>
                          {score.winner === 'Draw' ? 'Draw' : score.winner}
                        </span>
                      </div>
                      <div>
                        <span className="font-medium">Moves:</span> {score.moves}
                      </div>
                      {score.duration_seconds && (
                        <div>
                          <span className="font-medium">Duration:</span> {score.duration_seconds}s
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
