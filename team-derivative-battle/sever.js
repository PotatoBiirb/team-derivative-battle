const express = require("express");
const app = express();
const http = require("http").createServer(app);
const io = require("socket.io")(http);

let currentFunction = "";
let correctAnswer = "";
let teams = {}; // { teamName: { hp: number } }
let players = {}; // { socketId: teamName }

function newProblem() {
  const funcs = [
    { f: "3x^2 + 5x - 2", d: "6x+5" },
    { f: "sin(x)", d: "cos(x)" },
    { f: "e^x", d: "e^x" },
    { f: "x^3", d: "3x^2" },
    { f: "ln(x)", d: "1/x" },
  ];
  let pick = funcs[Math.floor(Math.random() * funcs.length)];
  currentFunction = pick.f;
  correctAnswer = pick.d.replace(/\s+/g, '');
}

app.use(express.static("public"));

io.on("connection", socket => {
  console.log("Player connected:", socket.id);

  socket.on("join", teamName => {
    players[socket.id] = teamName;
    if (!teams[teamName]) teams[teamName] = { hp: 100 };
    socket.emit("joined", { team: teamName, teams });
    io.emit("updateTeams", teams);
    newProblem();
    io.emit("problem", currentFunction);
  });

  socket.on("attack", ({ answer, target }) => {
    if (!teams[target] || teams[target].hp <= 0) return;
    if (answer.replace(/\s+/g, '') === correctAnswer) {
      teams[target].hp -= 20;
      if (teams[target].hp < 0) teams[target].hp = 0;
      io.emit("attackResult", { attacker: players[socket.id], target, success: true });
    } else {
      io.emit("attackResult", { attacker: players[socket.id], target, success: false });
    }
    io.emit("updateTeams", teams);
    newProblem();
    io.emit("problem", currentFunction);
  });

  socket.on("disconnect", () => {
    delete players[socket.id];
  });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
