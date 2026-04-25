// ============================================================
// SCHACH – Vollständige Spiellogik
// ============================================================

// ----- Figuren-Definitionen -----
const PAWN = 'p', KNIGHT = 'n', BISHOP = 'b', ROOK = 'r', QUEEN = 'q', KING = 'k';
const WHITE = 'w', BLACK = 'b';

const PIECES = {
    'wp': '♙', 'wn': '♘', 'wb': '♗', 'wr': '♖', 'wq': '♕', 'wk': '♔',
    'bp': '♟', 'bn': '♞', 'bb': '♝', 'br': '♜', 'bq': '♛', 'bk': '♚'
};

// ----- Spielzustand -----
let board = [];
let turn = WHITE;
let selected = null;          // { row, col } oder null
let possibleMoves = [];       // [{ row, col, ... }]
let lastMove = null;          // { from, to }
let gameOver = false;
let moveHistory = [];

// Rochade-Rechte
let castlingRights = {
    wk: true, wq: true,  // weiß: kingside, queenside
    bk: true, bq: true   // schwarz: kingside, queenside
};

// En-Passant-Zielfeld (das Feld, auf das en passant geschlagen werden kann)
let enPassantTarget = null;

// ----- Initialisierung -----
function initBoard() {
    board = Array(8).fill(null).map(() => Array(8).fill(null));
    const backRank = [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK];
    for (let c = 0; c < 8; c++) {
        board[0][c] = { type: backRank[c], color: BLACK };
        board[1][c] = { type: PAWN, color: BLACK };
        board[6][c] = { type: PAWN, color: WHITE };
        board[7][c] = { type: backRank[c], color: WHITE };
    }
    turn = WHITE;
    selected = null;
    possibleMoves = [];
    lastMove = null;
    gameOver = false;
    moveHistory = [];
    castlingRights = { wk: true, wq: true, bk: true, bq: true };
    enPassantTarget = null;
}

// ----- Figuren-Symbol -----
function getPieceSymbol(piece) {
    if (!piece) return '';
    return PIECES[piece.color + piece.type] || '';
}

// ----- Prüft, ob eine Position auf dem Brett ist -----
function inBounds(r, c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
}

// ----- Finde den König einer Farbe -----
function findKing(color) {
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const p = board[r][c];
            if (p && p.type === KING && p.color === color) return { row: r, col: c };
        }
    }
    return null;
}

// ----- Prüft, ob eine Farbe im Schach steht -----
function isInCheck(color) {
    const king = findKing(color);
    if (!king) return false;
    const opponent = color === WHITE ? BLACK : WHITE;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const p = board[r][c];
            if (p && p.color === opponent) {
                const moves = getRawMoves(r, c, board);
                for (const m of moves) {
                    if (m.row === king.row && m.col === king.col) return true;
                }
            }
        }
    }
    return false;
}

// ----- Rohe Züge einer Figur (ohne Schachprüfung) -----
function getRawMoves(row, col, boardState) {
    const piece = boardState[row][col];
    if (!piece) return [];
    const moves = [];
    const { type, color } = piece;
    const enemy = color === WHITE ? BLACK : WHITE;
    const dir = color === WHITE ? -1 : 1;

    if (type === PAWN) {
        // Vorwärts
        const nr = row + dir;
        if (inBounds(nr, col) && !boardState[nr][col]) {
            moves.push({ row: nr, col });
            // Doppelschritt von der Grundreihe
            const startRow = color === WHITE ? 6 : 1;
            if (row === startRow) {
                const nr2 = row + 2 * dir;
                if (!boardState[nr2][col]) {
                    moves.push({ row: nr2, col });
                }
            }
        }
        // Schlagen
        for (const dc of [-1, 1]) {
            const nc = col + dc;
            if (inBounds(nr, nc)) {
                if (boardState[nr][nc] && boardState[nr][nc].color === enemy) {
                    moves.push({ row: nr, col: nc });
                }
                // En Passant
                if (enPassantTarget && enPassantTarget.row === nr && enPassantTarget.col === nc) {
                    moves.push({ row: nr, col: nc, enPassant: true });
                }
            }
        }
    }

    if (type === KNIGHT) {
        const offsets = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
        for (const [dr, dc] of offsets) {
            const nr = row + dr, nc = col + dc;
            if (inBounds(nr, nc) && (!boardState[nr][nc] || boardState[nr][nc].color === enemy)) {
                moves.push({ row: nr, col: nc });
            }
        }
    }

    if (type === BISHOP || type === QUEEN) {
        for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
            let nr = row + dr, nc = col + dc;
            while (inBounds(nr, nc)) {
                if (boardState[nr][nc]) {
                    if (boardState[nr][nc].color === enemy) moves.push({ row: nr, col: nc });
                    break;
                }
                moves.push({ row: nr, col: nc });
                nr += dr; nc += dc;
            }
        }
    }

    if (type === ROOK || type === QUEEN) {
        for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            let nr = row + dr, nc = col + dc;
            while (inBounds(nr, nc)) {
                if (boardState[nr][nc]) {
                    if (boardState[nr][nc].color === enemy) moves.push({ row: nr, col: nc });
                    break;
                }
                moves.push({ row: nr, col: nc });
                nr += dr; nc += dc;
            }
        }
    }

    if (type === KING) {
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                const nr = row + dr, nc = col + dc;
                if (inBounds(nr, nc) && (!boardState[nr][nc] || boardState[nr][nc].color === enemy)) {
                    moves.push({ row: nr, col: nc });
                }
            }
        }
        // Rochade
        const kingRow = color === WHITE ? 7 : 0;
        if (row === kingRow && col === 4) {
            // Königsseite (kurz)
            if (castlingRights[color === WHITE ? 'wk' : 'bk']) {
                if (!boardState[kingRow][5] && !boardState[kingRow][6] &&
                    boardState[kingRow][7] && boardState[kingRow][7].type === ROOK && boardState[kingRow][7].color === color) {
                    // Darf nicht durch Schach gehen
                    if (!isSquareAttacked(kingRow, 4, color, boardState) &&
                        !isSquareAttacked(kingRow, 5, color, boardState) &&
                        !isSquareAttacked(kingRow, 6, color, boardState)) {
                        moves.push({ row: kingRow, col: 6, castling: 'kingside' });
                    }
                }
            }
            // Damenseite (lang)
            if (castlingRights[color === WHITE ? 'wq' : 'bq']) {
                if (!boardState[kingRow][3] && !boardState[kingRow][2] && !boardState[kingRow][1] &&
                    boardState[kingRow][0] && boardState[kingRow][0].type === ROOK && boardState[kingRow][0].color === color) {
                    if (!isSquareAttacked(kingRow, 4, color, boardState) &&
                        !isSquareAttacked(kingRow, 3, color, boardState) &&
                        !isSquareAttacked(kingRow, 2, color, boardState)) {
                        moves.push({ row: kingRow, col: 2, castling: 'queenside' });
                    }
                }
            }
        }
    }

    return moves;
}

// ----- Prüft, ob ein Feld von einer Farbe angegriffen wird -----
function isSquareAttacked(row, col, byColor, boardState) {
    const opponent = byColor;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const p = boardState[r][c];
            if (p && p.color === opponent) {
                // Temporär enPassantTarget für die Prüfung auf null setzen,
                // da wir hier nur echte Angriffe prüfen wollen
                const savedEP = enPassantTarget;
                enPassantTarget = null;
                const rawMoves = getRawMoves(r, c, boardState);
                enPassantTarget = savedEP;
                for (const m of rawMoves) {
                    if (m.row === row && m.col === col) return true;
                }
            }
        }
    }
    return false;
}

// ----- Legale Züge einer Figur (mit Schachprüfung) -----
function getLegalMoves(row, col) {
    const piece = board[row][col];
    if (!piece) return [];
    const rawMoves = getRawMoves(row, col, board);
    const legal = [];

    for (const move of rawMoves) {
        // Führe Zug temporär aus
        const captured = board[move.row][move.col];
        const savedEnPassant = enPassantTarget;
        const savedCastling = { ...castlingRights };

        // Zug ausführen
        board[move.row][move.col] = board[row][col];
        board[row][col] = null;

        // En Passant: entferne den geschlagenen Bauern
        if (move.enPassant) {
            board[row][move.col] = null;
        }

        // Rochade: Turm bewegen
        if (move.castling === 'kingside') {
            board[move.row][5] = board[move.row][7];
            board[move.row][7] = null;
        }
        if (move.castling === 'queenside') {
            board[move.row][3] = board[move.row][0];
            board[move.row][0] = null;
        }

        // Prüfe, ob der eigene König nach dem Zug im Schach steht
        if (!isInCheck(piece.color)) {
            legal.push(move);
        }

        // Zug rückgängig machen
        board[row][col] = board[move.row][move.col];
        board[move.row][move.col] = captured;

        if (move.enPassant) {
            board[row][move.col] = { type: PAWN, color: piece.color === WHITE ? BLACK : WHITE };
        }

        if (move.castling === 'kingside') {
            board[move.row][7] = board[move.row][5];
            board[move.row][5] = null;
        }
        if (move.castling === 'queenside') {
            board[move.row][0] = board[move.row][3];
            board[move.row][3] = null;
        }

        enPassantTarget = savedEnPassant;
        castlingRights = savedCastling;
    }

    return legal;
}

// ----- Prüft, ob der Spieler am Zug legal ziehen kann -----
function hasLegalMoves(color) {
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const p = board[r][c];
            if (p && p.color === color) {
                if (getLegalMoves(r, c).length > 0) return true;
            }
        }
    }
    return false;
}

// ----- Zug ausführen -----
function makeMove(fromRow, fromCol, toRow, toCol, moveData) {
    const piece = board[fromRow][fromCol];
    if (!piece) return;

    const captured = board[toRow][toCol];
    const savedEnPassant = enPassantTarget;
    const savedCastling = { ...castlingRights };

    // En Passant Target zurücksetzen
    enPassantTarget = null;

    // Doppelschritt: En Passant Target setzen
    if (piece.type === PAWN && Math.abs(toRow - fromRow) === 2) {
        enPassantTarget = { row: (fromRow + toRow) / 2, col: fromCol };
    }

    // Rochade-Rechte aktualisieren
    if (piece.type === KING) {
        if (piece.color === WHITE) { castlingRights.wk = false; castlingRights.wq = false; }
        else { castlingRights.bk = false; castlingRights.bq = false; }
    }
    if (piece.type === ROOK) {
        if (fromRow === 7 && fromCol === 0) castlingRights.wq = false;
        if (fromRow === 7 && fromCol === 7) castlingRights.wk = false;
        if (fromRow === 0 && fromCol === 0) castlingRights.bq = false;
        if (fromRow === 0 && fromCol === 7) castlingRights.bk = false;
    }
    // Wenn ein Turm geschlagen wird
    if (toRow === 7 && toCol === 0) castlingRights.wq = false;
    if (toRow === 7 && toCol === 7) castlingRights.wk = false;
    if (toRow === 0 && toCol === 0) castlingRights.bq = false;
    if (toRow === 0 && toCol === 7) castlingRights.bk = false;

    // Figur bewegen
    board[toRow][toCol] = piece;
    board[fromRow][fromCol] = null;

    // En Passant: geschlagenen Bauern entfernen
    if (moveData && moveData.enPassant) {
        board[fromRow][toCol] = null;
    }

    // Rochade: Turm bewegen
    if (moveData && moveData.castling === 'kingside') {
        board[toRow][5] = board[toRow][7];
        board[toRow][7] = null;
    }
    if (moveData && moveData.castling === 'queenside') {
        board[toRow][3] = board[toRow][0];
        board[toRow][0] = null;
    }

    // Bauernumwandlung
    if (piece.type === PAWN && (toRow === 0 || toRow === 7)) {
        board[toRow][toCol] = { type: QUEEN, color: piece.color };
    }

    lastMove = { from: { row: fromRow, col: fromCol }, to: { row: toRow, col: toCol } };

    // Spieler wechseln
    turn = turn === WHITE ? BLACK : WHITE;

    // Spielende prüfen
    checkGameEnd();
    render();
}

// ----- Spielende prüfen -----
function checkGameEnd() {
    const inCheck = isInCheck(turn);
    const hasLegal = hasLegalMoves(turn);

    if (inCheck && !hasLegal) {
        gameOver = true;
        const winner = turn === WHITE ? 'Schwarz' : 'Weiß';
        document.getElementById('message').textContent = `Schachmatt! ${winner} gewinnt!`;
        document.getElementById('status').textContent = 'Spiel beendet';
        return;
    }

    if (!inCheck && !hasLegal) {
        gameOver = true;
        document.getElementById('message').textContent = 'Patt! Unentschieden!';
        document.getElementById('status').textContent = 'Spiel beendet';
        return;
    }

    if (inCheck) {
        document.getElementById('message').textContent = 'Schach!';
    } else {
        document.getElementById('message').textContent = '';
    }

    document.getElementById('status').textContent =
        `${turn === WHITE ? 'Weiß' : 'Schwarz'} ist am Zug`;
}

// ============================================================
// UI / Rendering
// ============================================================

function render() {
    const boardEl = document.getElementById('board');
    boardEl.innerHTML = '';

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.classList.add((r + c) % 2 === 0 ? 'light' : 'dark');
            cell.dataset.row = r;
            cell.dataset.col = c;

            const piece = board[r][c];
            if (piece) {
                cell.textContent = getPieceSymbol(piece);
            }

            // Letzten Zug markieren
            if (lastMove) {
                if ((lastMove.from.row === r && lastMove.from.col === c) ||
                    (lastMove.to.row === r && lastMove.to.col === c)) {
                    cell.classList.add('last-move');
                }
            }

            // Ausgewählte Figur markieren
            if (selected && selected.row === r && selected.col === c) {
                cell.classList.add('selected');
            }

            // Mögliche Züge markieren
            const isPossible = possibleMoves.some(m => m.row === r && m.col === c);
            if (isPossible) {
                if (piece) {
                    cell.classList.add('possible-capture');
                } else {
                    cell.classList.add('possible-move');
                }
            }

            // Schach markieren
            if (piece && piece.type === KING && isInCheck(piece.color)) {
                cell.classList.add('check');
            }

            cell.addEventListener('click', () => onCellClick(r, c));
            boardEl.appendChild(cell);
        }
    }
}

// ----- Klick-Handler -----
function onCellClick(row, col) {
    if (gameOver) return;

    const piece = board[row][col];

    // Wenn eine Figur ausgewählt ist und das Zielfeld ein möglicher Zug ist
    if (selected) {
        const move = possibleMoves.find(m => m.row === row && m.col === col);
        if (move) {
            makeMove(selected.row, selected.col, row, col, move);
            selected = null;
            possibleMoves = [];
            return;
        }
    }

    // Eigene Figur auswählen
    if (piece && piece.color === turn) {
        selected = { row, col };
        possibleMoves = getLegalMoves(row, col);
        render();
        return;
    }

    // Sonst: Auswahl aufheben
    selected = null;
    possibleMoves = [];
    render();
}

// ----- Neues Spiel -----
function newGame() {
    initBoard();
    document.getElementById('message').textContent = '';
    document.getElementById('status').textContent = 'Weiß ist am Zug';
    render();
}

// ----- Start -----
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('new-game').addEventListener('click', newGame);
    newGame();
});
