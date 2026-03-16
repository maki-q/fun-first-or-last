"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import inventionsData from "./data.json";

interface Invention {
  name: string;
  year: number;
  fact: string;
  category: string;
  wikipedia: string;
  image?: string;
}

const inventions: Invention[] = inventionsData;

const TOTAL_ROUNDS = 20;

interface Round {
  left: Invention;
  right: Invention;
}

function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function generateRounds(): Round[] {
  const shuffled = shuffle(inventions);
  const rounds: Round[] = [];
  for (let i = 0; i + 1 < shuffled.length && rounds.length < TOTAL_ROUNDS; i += 2) {
    rounds.push({ left: shuffled[i], right: shuffled[i + 1] });
  }
  return rounds;
}

function getRating(score: number): { title: string; description: string } {
  if (score >= 18) return { title: "Historian", description: "You have an incredible sense of history." };
  if (score >= 14) return { title: "Time Traveler", description: "You clearly know your way around the timeline." };
  if (score >= 10) return { title: "Curious Mind", description: "Not bad! History is full of surprises." };
  return { title: "Lost in Time", description: "Don't worry, these are meant to be tricky!" };
}

type GamePhase = "playing" | "revealed" | "finished";

export default function FirstOrLast() {
  const [rounds, setRounds] = useState<Round[]>(generateRounds);
  const [currentRound, setCurrentRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [phase, setPhase] = useState<GamePhase>("playing");
  const [choice, setChoice] = useState<"left" | "right" | null>(null);
  const [isCorrect, setIsCorrect] = useState(false);

  const initGame = useCallback(() => {
    setRounds(generateRounds());
    setCurrentRound(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setPhase("playing");
    setChoice(null);
    setIsCorrect(false);
  }, []);

  const round = rounds[currentRound];

  const correctSide = useMemo(() => {
    if (!round) return "left";
    return round.left.year <= round.right.year ? "left" : "right";
  }, [round]);

  const handleChoice = useCallback(
    (side: "left" | "right") => {
      if (phase !== "playing" || !round) return;
      const correct = side === correctSide;
      setChoice(side);
      setIsCorrect(correct);
      if (correct) {
        setScore((s) => s + 1);
        setStreak((s) => {
          const next = s + 1;
          setBestStreak((b) => Math.max(b, next));
          return next;
        });
      } else {
        setStreak(0);
      }
      setPhase("revealed");
    },
    [phase, round, correctSide]
  );

  const handleNext = useCallback(() => {
    if (phase !== "revealed") return;
    if (currentRound + 1 >= TOTAL_ROUNDS) {
      setPhase("finished");
    } else {
      setCurrentRound((r) => r + 1);
      setChoice(null);
      setPhase("playing");
    }
  }, [phase, currentRound]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (phase === "playing") {
        if (e.key === "ArrowLeft" || e.key === "1") handleChoice("left");
        if (e.key === "ArrowRight" || e.key === "2") handleChoice("right");
      }
      if (phase === "revealed") {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          handleNext();
        }
      }
      if (phase === "finished") {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          initGame();
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [phase, handleChoice, handleNext, initGame]);

  if (rounds.length === 0) return null;

  const rating = getRating(score);
  const winner = correctSide === "left" ? round?.left : round?.right;

  return (
    <div style={styles.container}>
      <style>{cssAnimations}</style>

      {/* Header */}
      <div className="fol-header" style={styles.header}>
        <div style={styles.titleRow}>
          <h1 style={styles.title}>First or Last?</h1>
          {phase !== "finished" && (
            <div style={styles.roundBadge}>
              {currentRound + 1} / {TOTAL_ROUNDS}
            </div>
          )}
        </div>
        {phase !== "finished" && (
          <div style={styles.statsRow}>
            <div style={styles.stat}>
              <span style={styles.statLabel}>Score</span>
              <span style={styles.statValue}>{score}</span>
            </div>
            <div style={styles.stat}>
              <span style={styles.statLabel}>Streak</span>
              <span style={styles.statValue}>{streak}</span>
            </div>
          </div>
        )}
      </div>

      {/* Game area */}
      {phase !== "finished" && round && (
        <>
          <p className="fol-prompt" style={styles.prompt}>Which came first?</p>
          <div className="cards-row" style={styles.cardsContainer}>
            <Card
              invention={round.left}
              side="left"
              phase={phase}
              choice={choice}
              correctSide={correctSide}
              onClick={() => handleChoice("left")}
            />
            <div className="fol-vs" style={styles.vsContainer}>
              <span style={styles.vs}>vs</span>
            </div>
            <Card
              invention={round.right}
              side="right"
              phase={phase}
              choice={choice}
              correctSide={correctSide}
              onClick={() => handleChoice("right")}
            />
          </div>

          {/* Reveal info - always rendered to reserve space */}
          <div
            className="fol-reveal"
            style={{
              ...styles.revealSection,
              opacity: phase === "revealed" ? 1 : 0,
              visibility: phase === "revealed" ? "visible" as const : "hidden" as const,
              transition: phase === "revealed" ? "opacity 0.4s ease" : "none",
              pointerEvents: phase === "revealed" ? "auto" as const : "none" as const,
            }}
          >
            <div
              style={{
                ...styles.resultBanner,
                backgroundColor: isCorrect
                  ? "rgba(34, 197, 94, 0.12)"
                  : "rgba(239, 68, 68, 0.12)",
                borderColor: isCorrect
                  ? "rgba(34, 197, 94, 0.3)"
                  : "rgba(239, 68, 68, 0.3)",
              }}
            >
              <span
                style={{
                  ...styles.resultText,
                  color: isCorrect ? "#4ade80" : "#f87171",
                }}
              >
                {isCorrect ? "Correct!" : "Not quite!"}
              </span>
            </div>
            <p style={styles.factText}>
              {winner?.name} ({winner?.year}) came first. {winner?.fact}
            </p>
            {winner?.wikipedia && (
              <a
                href={winner.wikipedia}
                target="_blank"
                rel="noopener noreferrer"
                style={styles.sourceLink}
              >
                Source: Wikipedia ↗
              </a>
            )}
            <button className="fol-btn" onClick={handleNext} style={styles.nextButton} tabIndex={phase === "revealed" ? 0 : -1}>
              {currentRound + 1 >= TOTAL_ROUNDS ? "See Results" : "Next Round"}
            </button>
            <p style={styles.hintText}>Press Space or Enter to continue</p>
          </div>
        </>
      )}

      {/* Final screen */}
      {phase === "finished" && (
        <div style={styles.finalScreen}>
          <div style={styles.finalCard}>
            <div style={styles.finalScoreCircle}>
              <span style={styles.finalScoreNumber}>{score}</span>
              <span style={styles.finalScoreTotal}>/ {TOTAL_ROUNDS}</span>
            </div>
            <h2 style={styles.ratingTitle}>{rating.title}</h2>
            <p style={styles.ratingDesc}>{rating.description}</p>
            <div style={styles.finalStats}>
              <div style={styles.finalStatItem}>
                <span style={styles.finalStatValue}>{score}</span>
                <span style={styles.finalStatLabel}>Correct</span>
              </div>
              <div style={styles.finalStatDivider} />
              <div style={styles.finalStatItem}>
                <span style={styles.finalStatValue}>{bestStreak}</span>
                <span style={styles.finalStatLabel}>Best Streak</span>
              </div>
              <div style={styles.finalStatDivider} />
              <div style={styles.finalStatItem}>
                <span style={styles.finalStatValue}>
                  {Math.round((score / TOTAL_ROUNDS) * 100)}%
                </span>
                <span style={styles.finalStatLabel}>Accuracy</span>
              </div>
            </div>
            <button className="fol-btn" onClick={initGame} style={styles.playAgainButton}>
              Play Again
            </button>
            <p style={styles.hintText}>Press Space or Enter to play again</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Card Component ─── */

function Card({
  invention,
  side,
  phase,
  choice,
  correctSide,
  onClick,
}: {
  invention: Invention;
  side: "left" | "right";
  phase: GamePhase;
  choice: "left" | "right" | null;
  correctSide: "left" | "right";
  onClick: () => void;
}) {
  const isRevealed = phase === "revealed";
  const isCorrectCard = side === correctSide;
  const wasChosen = choice === side;
  const imageSrc = invention.image;

  let borderColor = "rgba(255,255,255,0.1)";
  if (isRevealed) {
    if (isCorrectCard) borderColor = "rgba(34, 197, 94, 0.5)";
    else if (wasChosen) borderColor = "rgba(239, 68, 68, 0.5)";
  }

  return (
    <button
      onClick={onClick}
      disabled={phase !== "playing"}
      tabIndex={phase === "playing" ? 0 : -1}
      className={`game-card ${phase === "playing" ? "game-card-interactive" : ""}`}
      style={{
        ...styles.card,
        borderColor,
        cursor: phase === "playing" ? "pointer" : "default",
      }}
    >
      {/* Image area */}
      <div
        className="card-image"
        style={{
          width: "100%",
          aspectRatio: "4 / 3",
          borderRadius: "12px",
          overflow: "hidden",
          backgroundColor: "rgba(255,255,255,0.04)",
          marginBottom: 6,
          position: "relative",
        }}
      >
        {imageSrc ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={imageSrc}
            alt=""
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "rgba(255,255,255,0.12)",
              fontSize: 48,
              fontWeight: 300,
              userSelect: "none",
            }}
          >
            ?
          </div>
        )}
        {/* Subtle color tint on reveal */}
        {isRevealed && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: isCorrectCard
                ? "rgba(34, 197, 94, 0.15)"
                : wasChosen
                  ? "rgba(239, 68, 68, 0.12)"
                  : "transparent",
              transition: "background 0.4s ease",
            }}
          />
        )}
      </div>
      {/* Text */}
      <div className="card-text" style={{ display: "flex", flexDirection: "column" as const, alignItems: "center", gap: 2, width: "100%" }}>
        <span style={styles.categoryLabel}>{invention.category}</span>
        <span style={styles.inventionName}>{invention.name}</span>
        <span
          className="year-reveal"
          style={{
            ...styles.yearText,
            color: isCorrectCard ? "#4ade80" : wasChosen ? "#f87171" : "#888",
            opacity: isRevealed ? 1 : 0,
            visibility: isRevealed ? "visible" as const : "hidden" as const,
            transition: isRevealed ? "opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1)" : "none",
          }}
        >
          {invention.year}
        </span>
      </div>
    </button>
  );
}

/* ─── CSS Animations ─── */

const cssAnimations = `
  .game-card {
    transition: border-color 0.4s ease, background-color 0.4s ease, transform 0.15s ease, box-shadow 0.15s ease;
    -webkit-tap-highlight-color: transparent;
    outline: none;
    font-family: inherit;
  }
  .game-card:focus-visible {
    outline: 2px solid rgba(99, 179, 237, 0.8);
    outline-offset: 2px;
  }
  .game-card-interactive:hover {
    border-color: rgba(255,255,255,0.25) !important;
    background-color: rgba(255,255,255,0.06) !important;
    transform: translateY(-2px);
    box-shadow: 0 8px 32px rgba(0,0,0,0.3);
  }
  .game-card-interactive:active {
    transform: translateY(0);
  }
  .fol-btn:focus-visible {
    outline: 2px solid rgba(99, 179, 237, 0.8);
    outline-offset: 2px;
  }
  .year-reveal {
    transition: opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1);
  }
  @media (max-width: 700px) {
    .cards-row {
      flex-direction: column !important;
      gap: 4px !important;
    }
    .cards-row .game-card {
      max-width: 100% !important;
      padding: 8px !important;
      flex: 0 1 auto !important;
      flex-direction: row-reverse !important;
      align-items: center !important;
      gap: 10px !important;
    }
    .cards-row .card-image {
      aspect-ratio: 1 / 1 !important;
      width: 80px !important;
      min-width: 80px !important;
      margin-bottom: 0 !important;
      border-radius: 8px !important;
    }
    .cards-row .card-text {
      align-items: flex-start !important;
      text-align: left !important;
    }
    .fol-header {
      padding-top: 4px !important;
      margin-bottom: 0px !important;
    }
    .fol-prompt {
      margin-top: 2px !important;
      margin-bottom: 6px !important;
      font-size: 13px !important;
    }
    .fol-reveal {
      margin-top: 16px !important;
      gap: 6px !important;
    }
    .fol-vs {
      margin: 2px 0 !important;
      font-size: 12px !important;
    }
  }
`;

/* ─── Styles ─── */

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: "fixed",
    top: 64,
    left: 0,
    right: 0,
    bottom: 0,
    background: "#1a1a2e",
    color: "#fff",
    fontFamily: "system-ui, -apple-system, sans-serif",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    overflow: "auto",
    padding: "20px 20px 40px",
  },
  header: {
    width: "100%",
    maxWidth: 720,
    marginBottom: 8,
  },
  titleRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 700,
    margin: 0,
    letterSpacing: "-0.02em",
  },
  roundBadge: {
    fontSize: 13,
    color: "#888",
    background: "rgba(255,255,255,0.06)",
    padding: "4px 12px",
    borderRadius: 20,
    fontVariantNumeric: "tabular-nums",
  },
  statsRow: {
    display: "flex",
    gap: 24,
  },
  stat: {
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  statLabel: {
    fontSize: 13,
    color: "#666",
    textTransform: "uppercase" as const,
    letterSpacing: "0.05em",
  },
  statValue: {
    fontSize: 20,
    fontWeight: 700,
    fontVariantNumeric: "tabular-nums",
  },
  prompt: {
    fontSize: 15,
    color: "#888",
    marginBottom: 12,
    marginTop: 8,
  },
  cardsContainer: {
    display: "flex",
    gap: 12,
    width: "100%",
    maxWidth: 860,
    alignItems: "stretch",
    flexWrap: "wrap" as const,
    justifyContent: "center",
  },
  vsContainer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  vs: {
    fontSize: 14,
    color: "#555",
    fontWeight: 600,
    textTransform: "uppercase" as const,
    letterSpacing: "0.1em",
  },
  card: {
    flex: "1 1 300px",
    maxWidth: 400,
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 16,
    padding: "12px 12px 16px",
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 2,
    backgroundColor: "rgba(255,255,255,0.04)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    textAlign: "center" as const,
  },
  categoryLabel: {
    fontSize: 11,
    color: "#666",
    textTransform: "uppercase" as const,
    letterSpacing: "0.1em",
    fontWeight: 500,
  },
  inventionName: {
    fontSize: 20,
    fontWeight: 600,
    color: "#fff",
    lineHeight: 1.2,
  },
  yearReveal: {
    transition: "opacity 0.5s ease, transform 0.5s ease",
    marginTop: 0,
  },
  yearText: {
    fontSize: 28,
    fontWeight: 800,
    fontVariantNumeric: "tabular-nums",
  },
  revealSection: {
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    marginTop: 16,
    gap: 10,
    maxWidth: 860,
    width: "100%",
    textAlign: "center" as const,
  },
  resultBanner: {
    padding: "8px 20px",
    borderRadius: 12,
    border: "1px solid",
  },
  resultText: {
    fontSize: 16,
    fontWeight: 700,
  },
  factText: {
    fontSize: 14,
    color: "#aaa",
    lineHeight: 1.6,
    maxWidth: "100%",
  },
  nextButton: {
    background: "rgba(255,255,255,0.1)",
    color: "#fff",
    border: "1px solid rgba(255,255,255,0.15)",
    borderRadius: 12,
    padding: "12px 32px",
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer",
    fontFamily: "inherit",
    transition: "background 0.2s, border-color 0.2s",
  },
  sourceLink: {
    fontSize: 12,
    color: "#666",
    textDecoration: "none",
    transition: "color 0.2s",
  },
  hintText: {
    fontSize: 12,
    color: "#555",
    marginTop: 4,
  },
  finalScreen: {
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    width: "100%",
    paddingTop: 32,
  },
  finalCard: {
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 20,
    padding: "48px 40px",
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    gap: 16,
    maxWidth: 400,
    width: "100%",
    backdropFilter: "blur(12px)",
  },
  finalScoreCircle: {
    display: "flex",
    alignItems: "baseline",
    gap: 4,
    marginBottom: 8,
  },
  finalScoreNumber: {
    fontSize: 64,
    fontWeight: 800,
    fontVariantNumeric: "tabular-nums",
  },
  finalScoreTotal: {
    fontSize: 24,
    color: "#666",
    fontWeight: 500,
  },
  ratingTitle: {
    fontSize: 28,
    fontWeight: 700,
    margin: 0,
    letterSpacing: "-0.02em",
  },
  ratingDesc: {
    fontSize: 15,
    color: "#888",
    margin: 0,
    textAlign: "center" as const,
  },
  finalStats: {
    display: "flex",
    gap: 24,
    marginTop: 16,
    marginBottom: 8,
  },
  finalStatItem: {
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    gap: 4,
  },
  finalStatValue: {
    fontSize: 22,
    fontWeight: 700,
    fontVariantNumeric: "tabular-nums",
  },
  finalStatLabel: {
    fontSize: 11,
    color: "#666",
    textTransform: "uppercase" as const,
    letterSpacing: "0.05em",
  },
  finalStatDivider: {
    width: 1,
    alignSelf: "stretch",
    background: "rgba(255,255,255,0.1)",
  },
  playAgainButton: {
    background: "#fff",
    color: "#0a0a0a",
    border: "none",
    borderRadius: 12,
    padding: "14px 40px",
    fontSize: 16,
    fontWeight: 700,
    cursor: "pointer",
    fontFamily: "inherit",
    marginTop: 8,
    transition: "opacity 0.2s",
  },
};
