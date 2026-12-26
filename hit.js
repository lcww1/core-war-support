(() => {
  "use strict";
  const lab = document.getElementById("hit");
  const steps = [
    {
      title: "Fire one turn early", opening: 6, end: 7, shot: 6,
      text: "Three Imps take turns copying MOV 27 cells ahead. One Shot acts second and writes DAT just once. An Imp that runs DAT stops. One Shot fires at 58 on turn 6. On turn 7 the Imp at 31 copies MOV to 58.",
      prompt: "What is at 58 after turn 7?", options: ["DAT", "MOV", "JMP"], answer: 1,
      hint: "One Shot fires only once. Who writes to 58 on turn 7?",
      why: "31 + 27 = 58. The copy arrives after the shot. The first Imp will find MOV."
    },
    {
      title: "Two writes, one cell", opening: 6, end: 7, shot: 7,
      text: "Keep the target at 58. Delay the shot to turn 7. The Imp at 31 copies MOV to 58 first. One Shot then writes DAT to that same cell. The next Imp is waiting at 58.",
      prompt: "What is at 58 after both writes?", options: ["DAT", "MOV", "JMP"], answer: 0,
      hint: "Read the two moves in order. Which instruction was written last?",
      why: "DAT wins the last write. The queue still has three entries. The damage comes when an Imp reads 58."
    },
    {
      title: "Read the queue", opening: 7, end: 8, shot: 7,
      text: "The turn 7 shot has landed. All three processes are still waiting. Only the first runs on turn 8. It reads cell 58 and finds DAT instead of the MOV it needed.",
      prompt: "How many Imps remain after turn 8?", options: ["1", "2", "3"], answer: 1,
      hint: "Cross out just the first entry in the queue.",
      why: "Two remain. Their next addresses are 5 and 32. A single DAT stops only the process that runs it."
    },
    {
      title: "Follow the missing copies", opening: 8, end: 12, shot: 7,
      text: "The stopped Imp never copied MOV to 5. A spare MOV from the launcher is still there, so 5 can copy to 32 and 32 to 59. But nobody runs at 59 to supply 6. Without a MOV at 6, who will supply 33?",
      prompt: "How many Imps survive turn 12?", options: ["0", "1", "2"], answer: 0,
      hint: "Trace the missing copies. What will the Imps at 6 and 33 run?",
      why: "All three stop. Use Previous twice to see 6 and 33 waiting on DAT. One Shot never fired again."
    },
    {
      title: "Fire one turn later", opening: 7, end: 13, shot: 8,
      text: "Replay with the shot on turn 8. Imp reads cell 58 first and copies MOV to 5. Only then does One Shot write DAT at 58. Compare the queue with the turn 7 shot.",
      prompt: "How many Imps remain after turn 8?", options: ["1", "2", "3"], answer: 2,
      hint: "Does the write at 58 happen before or after the Imp there runs?",
      why: "All three survive. Cell 58 holds DAT in both trials, but this time Imp has already moved. Choose Last to check."
    },
    {
      title: "Find the right moment", opening: 4, end: 13, shot: 7,
      text: "The ring reads 58, 5 and 32 on turns 8, 9 and 10 respectively. Early means the ring repairs the cell. Hit means an Imp runs DAT. Late means Imp has already read the cell. Find a hit for each target.",
      prompt: "What happens to this shot?", options: ["Early", "Hit", "Late"], practice: true
    }
  ];

  // The launcher and its two split destinations are fixed in this experiment.
  // Run one process, take a snapshot, then let the timer act if the ring lives.
  function run(target, shot) {
    const core = Array(80).fill("DAT"), queue = [0], frames = [];
    core.splice(0, 6, "MOV", "MOV", "SPL", "SPL", "JMP", "MOV");
    const seeds = [57, 31];
    let countdown = shot - 1, fired = false;
    for (let turn = 1; queue.length && turn <= 13; turn++) {
      const pc = queue.shift(), states = [core[target]];
      let ring, timer, write;
      if (core[pc] === "SPL") {
        const child = seeds[pc - 2];
        queue.push(pc + 1, child);
        ring = "SPL at " + pc + " starts a child at " + child + ".";
      } else if (core[pc] === "MOV") {
        write = pc < 2 ? seeds[pc] : (pc + 27) % 80;
        core[write] = core[pc < 2 ? 5 : pc];
        queue.push(pc + 1);
        ring = "MOV at " + pc + " copies MOV to " + write + ".";
      } else if (core[pc] === "DAT") {
        ring = "DAT at " + pc + " stops one Imp.";
      } else {
        throw Error("Unexpected ring instruction at " + pc);
      }
      states.push(core[target]);
      if (!queue.length) timer = "No move. The round has ended.";
      else if (countdown > 0) {
        countdown--;
        timer = countdown ? "Countdown drops to " + countdown + "." : "Countdown at zero. Fires next turn.";
      } else if (!fired) {
        fired = true;
        core[target] = "DAT";
        timer = "Writes DAT at " + target + ".";
      } else timer = "Jumps in place at 42.";
      states.push(core[target]);
      frames.push({turn, pc, write, states, ring, timer, queue: queue.slice(), cells: queue.map(n => core[n])});
    }
    const copy = frames.find(f => f.write === target).turn;
    const read = frames.find(f => f.pc === target).turn;
    const reveal = Math.max(shot, read);
    if (shot < copy) return {frames, reveal, result: "Early",
      why: "MOV replaces DAT at " + target + " on turn " + copy + ". Imp runs MOV on turn " + read + "."};
    if (shot < read) return {frames, reveal, result: "Hit",
      why: "DAT replaces MOV at " + target + " on turn " + shot + ". The last Imp stops on turn " + frames.length + "."};
    return {frames, reveal, result: "Late",
      why: "Imp runs MOV at " + target + " on turn " + read + " before One Shot writes DAT."};
  }

  const find = selector => lab.querySelector(selector);
  const each = (selector, fn) => lab.querySelectorAll(selector).forEach(fn);
  let stage, step, target, shot, trial, position, unlocked;
  const limit = () => unlocked ? Math.min(step.end, trial.frames.length) : step.opening;
  function draw(turn) {
    position = Math.max(1, Math.min(turn, limit()));
    const frame = trial.frames[position - 1];
    find("#turn").textContent = "Turn " + position + " · Target " + target + " · Shot on " + shot;
    find("#ring-action").textContent = frame.ring;
    find("#timer-action").textContent = frame.timer;
    find("#cell").textContent = "Cell " + target + " during turn " + position;
    find("#states").innerHTML = ["Before", "After ring", "End of turn"].map((name, i) =>
      '<div><small>' + name + '</small><code>' + frame.states[i] + '</code></div>').join("");
    find("#queue").innerHTML = frame.queue.length ? frame.queue.map((cell, i) =>
      '<div role="img" aria-label="Position ' + (i + 1) + ', cell ' + cell + ', ' + frame.cells[i] +
      '"><b>' + cell + '</b><code>' + frame.cells[i] + '</code></div>').join("") :
      '<strong>Empty · ring stopped</strong>';
    each("[data-move]", button => {
      const back = ["first", "prev"].includes(button.dataset.move);
      button.setAttribute("aria-disabled", back ? position === 1 : position === limit());
    });
  }
  function answer(index) {
    const correct = step.practice ? step.options[index] === trial.result : index === step.answer;
    unlocked = correct || !!step.practice;
    draw(step.practice ? trial.reveal : correct && stage === 4 ? 8 : limit());
    const message = step.practice ? trial.why : correct ? step.why : step.hint;
    each("[data-choice]", (other, i) => {
      other.setAttribute("aria-pressed", i === index);
      other.classList.toggle("correct", i === index && correct);
    });
    find("#feedback").textContent = (correct ? "Correct. " : "Look again. ") + message;
    find("#next").hidden = !unlocked;
  }
  function load() {
    unlocked = false;
    trial = run(target, shot);
    find(".choices").innerHTML = step.options.map((opt, i) =>
      '<button aria-pressed="false" data-choice="' + i + '">' + opt + '</button>').join("");
    find("#feedback").textContent = "";
    find("#next").hidden = true;
    draw(step.opening);
  }
  function picker(id, title, values) {
    return '<label>' + title + ' <select id="' + id + '">' + values.map(v =>
      '<option>' + v + '</option>').join("") + '</select></label>';
  }
  function openStep(n, focus = true) {
    stage = n;
    step = steps[n];
    target = 58;
    shot = step.shot;
    lab.innerHTML = '<div class="progress"><span>Step ' + (n + 1) + ' of 6</span>' +
      '<progress value="' + (n + 1) + '" max="6" aria-label="Experiment progress"></progress><button id="restart">Restart</button></div>' +
      '<div class="experiment"><div class="question"><h2 tabindex="-1">' + step.title + '</h2><p>' + step.text + '</p>' +
      (step.practice ? '<div class="settings">' + picker("target", "Target", [58, 5, 32]) +
        picker("shot", "Fire on turn", [5, 6, 7, 8, 9, 10, 11]) + '</div><p id="previous"></p>' : "") +
      '</div><div class="trace"><div aria-live="polite" aria-atomic="true"><p id="turn"></p>' +
      '<div class="move"><b>1 · Imp Ring</b><span id="ring-action"></span></div>' +
      '<div class="move"><b>2 · One Shot</b><span id="timer-action"></span></div>' +
      '<p id="cell"></p><div class="strip" id="states"></div>' +
      '<p>Ring queue · next to run first</p><div id="queue" class="strip"></div></div>' +
      '<div class="trace-controls"><button data-move="first">Start</button><button data-move="prev">Previous</button>' +
      '<button data-move="next">Next</button><button data-move="last">Last</button></div>' +
      '<p class="legend">Compare the final contents of the target with the next instruction in the queue.</p>' +
      '</div><div class="console"><div id="prompt">' + step.prompt + '</div>' +
      '<div class="choices" role="group" aria-labelledby="prompt"></div><p id="feedback" role="status"></p></div></div>' +
      '<div class="controls"><button id="prev" class="textlink"' + (!n ? " hidden" : "") + '>Back</button>' +
      '<button id="next" class="button" hidden>' + (step.practice ? "Explain the timing" : "Continue") + ' →</button></div>';
    if (step.practice) {
      find("#target").value = String(target);
      find("#shot").value = String(shot);
    }
    load();
    if (focus) {
      find("h2").focus({preventScroll: true});
      lab.scrollIntoView({block: "start"});
    }
  }

  lab.addEventListener("change", () => {
    if (!step.practice) return;
    if (unlocked) {
      find("#previous").textContent = "Previous · Cell " + target + " · Shot " + shot + " · " + trial.result;
    }
    shot = Number(find("#shot").value);
    target = Number(find("#target").value);
    load();
  });
  lab.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || button.getAttribute("aria-disabled") === "true") return;
    const {move, choice} = button.dataset;
    if (move) draw({first: 1, prev: position - 1, next: position + 1, last: limit()}[move]);
    else if (choice !== undefined) answer(Number(choice));
    else if (button.id === "restart") openStep(0);
    else if (button.id === "prev") openStep(stage - 1);
    else if (button.id === "next" && !step.practice) openStep(stage + 1);
    else if (button.id === "next") {
      const proof = document.getElementById("proof");
      proof.open = true;
      proof.querySelector("summary").focus();
      proof.scrollIntoView();
    }
  });
  openStep(0, false);
})();
