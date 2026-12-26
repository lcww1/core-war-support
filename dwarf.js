(() => {
  "use strict";
  const lab = document.querySelector("#miss");
  const steps = [
    {
      title: "How far does four reach?",
      text: "Start with a mark at 0. Add four each time. After 19, wrap back to 0. Follow the marks until a cell repeats. Count 0 just once.",
      prompt: "How many different cells do you mark?", options: [4, 5, 20], answer: 5,
      hint: "Include the first mark. Stop just before you count the same cell twice.",
      why: "Five cells. The next mark returns to 0 and the same five repeat."
    },
    {
      title: "Can you reach every cell?",
      text: "The distance between marks is the stride. Try different strides on the same ring. Which one visits every cell before it returns to 0?",
      prompt: "Which stride covers all 20?", options: [3, 4, 5], answer: 3,
      hint: "That stride divides 20 exactly. Try a number that shares no factor greater than one with 20.",
      why: "Three and 20 share only the factor 1. Divide 20 by the greatest common divisor (GCD) of the ring size and stride to count the different marks."
    },
    {
      title: "Now the target moves",
      text: "Dwarf lays a stop instruction (DAT) every three cycles. Imp copies itself one cell per cycle. Between drops, Dwarf’s target advances five cells and Imp advances three.",
      prompt: "How many cells does Dwarf gain per drop?", options: [5, 3, 2], answer: 2,
      hint: "How far has Imp moved while Dwarf runs ADD, MOV and JMP? Subtract that from five.",
      why: "Dwarf gains 5 − 3 = 2 cells. When both addresses move, the difference between their steps tells you how the gap changes."
    },
    {
      title: "Can the gap reach zero?",
      text: "Dwarf starts at 3413 and Imp at 4291. On the first drop Dwarf writes to 3421. Imp is about to run 4292. The gap is 871 and shrinks by two each time.",
      prompt: "Will Dwarf catch Imp?", options: ["Yes", "No"], answer: "No",
      hint: "Subtract two from 871 repeatedly. Could adding a whole lap of 8,000 ever make that number even?",
      why: "The gap goes from +1 to −1, skipping zero. It stays odd even across a lap of 8,000. Imp overwrites older traps. Both programs survive to the 80,000-cycle limit."
    },
    {
      title: "Move Imp one cell",
      text: "Keep the stride at five. Start Imp at 4292 instead. Now Imp will run 4293 at the first drop. The gap is 872.",
      prompt: "How many more drops will close the gap?", options: [435, 436, 872], answer: 436,
      hint: "The first drop is numbered zero. Divide the new gap by the number of cells gained each time.",
      why: "872 ÷ 2 = 436. At cycle 1309 Dwarf writes DAT into 5601 just before Imp runs it. The same code now wins."
    },
    {
      title: "Test your rule",
      text: "Choose a stride and an Imp start. Make a prediction, check it, then change just one setting. Can you find a win and a tie with the same stride? Explain why.",
      prompt: "Will Dwarf hit Imp or miss?", options: ["Hit", "Miss"]
    }
  ];
  let stage, stride, start, index, completedTrial;
  const find = selector => lab.querySelector(selector);
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const values = (n, from = 0) => Array.from({length: n}, (_, i) => i + from);
  const picker = (label, id, items, selected) => '<label>' + label + ' <select id="' + id + '">' +
    items.map(i => '<option' + (i === selected ? " selected" : "") + '>' + i + '</option>').join("") + '</select></label>';
  const controls = (id, actions) => '<div class="trace-controls" id="' + id + '">' +
    actions.map(([key, label]) => '<button data-move="' + key + '">' + label + '</button>').join("") + '</div>';

  // Only the two fixed strides and six placements below are modelled. The
  // traces stop before wraparound, at the first crossing or the fatal write.
  function drop(k) {
    const target = 3416 + stride * (k + 1), imp = start + 1 + 3 * k;
    return {k, target, imp, gap: imp - target, cycle: 1 + 3 * k};
  }
  const limit = () => stage < 2 ? 20 / gcd(20, stride) : Math.ceil(drop(0).gap / (stride - 3));

  function ring() {
    const path = values(index + 1).map(i => i * stride % 20);
    const point = i => [160 + 139 * Math.sin(i * Math.PI / 10), 160 - 139 * Math.cos(i * Math.PI / 10)];
    const nodes = values(20).map(i => {
      const marked = path.includes(i);
      return '<g transform="translate(' + point(i) + ')" class="' + (marked ? 'marked' : '') + '">' +
        (path[index] === i ? '<circle r="20"/>' : '') +
        '<circle r="16"/><text y="5">' + i + '</text></g>';
    });
    find(".visual").innerHTML = '<svg viewBox="0 0 320 320" class="orbit" aria-hidden="true">' +
      '<circle cx="160" cy="160" r="139"/><polyline points="' + path.map(point).join(" ") + '"/>' +
      nodes.join("") + '<rect x="111" y="143" width="98" height="34" rx="6"/>' +
      '<text x="160" y="165">Stride ' + stride + '</text></svg>';
    find("#reading").textContent = index === limit()
      ? "Back at 0 · " + index + " distinct cells" + (stage ? " · 20 ÷ " + gcd(20, stride) + " = " + index + " · GCD = " + gcd(20, stride) : "")
      : "Marked " + path[index] + " · " + path.length + " distinct " + (index ? "cells" : "cell");
    find("#path").textContent = path.join(" → ");
  }

  function race() {
    const {k, cycle, target, imp, gap} = drop(index);
    const rows = values(3, Math.min(Math.max(0, k - 1), limit() - 2)).map(drop);
    find(".visual").innerHTML = '<div class="duel"><div>Dwarf writes<b>' + target +
      '</b></div><div>Imp will run<b>' + imp + '</b></div></div>' +
      '<table><caption>Drop ' + k + ' · Cycle ' + cycle + '</caption>' +
      '<thead><tr><th>Drop</th><th>Dwarf</th><th>Imp</th><th>Gap</th></tr></thead><tbody>' +
      rows.map(r => '<tr' + (r.k === k ? ' aria-current="true"' : '') +
        '><th scope="row">' + r.k + '</th><td>' + r.target + '</td><td>' + r.imp + '</td><td>' + r.gap + '</td></tr>').join("") +
      '</tbody></table>';
    find("#reading").textContent = 'Drop ' + k + ' · Gap = ' + imp + ' − ' + target + ' = ' + gap;
    find("#setup").textContent = 'Stride ' + stride + ' · Dwarf 3413 · Imp ' + start;
  }

  function draw(k) {
    index = Math.max(0, Math.min(k, limit()));
    if (stage < 2) ring(); else race();
    lab.querySelectorAll("[data-move]").forEach(button => {
      const back = ["first", "prev"].includes(button.dataset.move);
      button.setAttribute("aria-disabled", back ? index === 0 : index === limit());
    });
  }

  function answer(button) {
    const step = steps[stage], option = step.options[Number(button.dataset.option)];
    let message, ok;
    if (stage === 5) {
      draw(limit());
      const last = drop(index), hit = last.gap === 0;
      ok = option === (hit ? "Hit" : "Miss");
      completedTrial = "Previous trial · stride " + stride + " · Imp " + start + (hit ? " · Dwarf won" : " · tie");
      message = "Starting gap " + drop(0).gap + ". " + (hit
        ? "Dwarf wins at cell " + last.target + ", cycle " + last.cycle + "."
        : "The gap skips zero. Both survive to 80,000 cycles. It’s a tie.");
    } else {
      ok = option === step.answer;
      message = ok ? step.why : step.hint;
      if (stage === 1) {
        stride = option;
        find("#stride").value = stride;
        draw(limit());
      } else if (ok) draw(stage === 2 ? 1 : limit());
    }
    lab.querySelectorAll(".choices button").forEach(other => {
      other.setAttribute("aria-pressed", other === button);
      other.classList.toggle("correct", other === button && ok);
    });
    find("#feedback").textContent = (ok ? "Correct. " : "Look again. ") + message;
    find("#next").hidden = !ok && stage !== 5;
  }

  function openStep(n, focus = true) {
    completedTrial = "";
    stage = n;
    stride = n < 2 ? 4 : 5;
    start = n === 4 ? 4292 : 4291;
    const step = steps[n], isRing = n < 2;
    lab.innerHTML = '<div class="progress"><span>Step ' + (n + 1) + ' of 6</span>' +
      '<progress value="' + (n + 1) + '" max="6" aria-label="Experiment progress"></progress><button id="restart">Restart</button></div>' +
      '<div class="experiment"><div class="question"><h2 tabindex="-1">' + step.title + '</h2><p>' + step.text + '</p>' +
      (n === 5 ? '<div class="settings">' + picker("Stride", "stride", [4, 5], stride) + picker("Imp starts at", "start", values(6, 4289), start) + '</div><p id="previous"></p>' : '') +
      '</div><div class="trace">' +
      (isRing ? (n === 1 ? picker("Stride", "stride", values(10, 1), stride) : '') : '<p id="setup"></p>') +
      '<div class="visual"></div><p id="reading" role="status"></p>' +
      (isRing ? controls("marks", [["prev", "Undo mark"], ["next", "Next mark"], ["last", "Complete loop"]]) + '<p id="path"></p>'
       : controls("drops", [["first", "First"], ["prev", "Previous"], ["next", "Next"], ["last", "Closest pass"]]) +
         '<p>Count drops from 0. Dwarf acts first. A negative gap means Dwarf has gone past Imp.</p>') +
      '</div><div class="console"><div id="prompt">' + step.prompt + '</div>' +
      '<div class="choices" role="group" aria-labelledby="prompt">' +
      step.options.map((value, i) => '<button aria-pressed="false" data-option="' + i + '">' + value + '</button>').join("") +
      '</div><p id="feedback" role="status"></p></div></div>' +
      '<div class="controls"><button id="prev" class="textlink"' + (!n ? " hidden" : "") + '>Back</button>' +
      '<button id="next" class="button" hidden>' + (n === 5 ? "Explain the rule" : "Continue") + ' →</button></div>';
    draw(n === 1 ? limit() : isRing ? 2 : 0);
    if (focus) {
      find("h2").focus({preventScroll: true});
      lab.scrollIntoView({block: "start"});
    }
  }

  lab.addEventListener("change", event => {
    if (event.target.id === "stride") stride = Number(event.target.value);
    else if (event.target.id === "start") start = Number(event.target.value);
    if (stage === 1) return draw(limit());
    if (completedTrial) {
      find("#previous").textContent = completedTrial;
      completedTrial = "";
    }
    lab.querySelectorAll(".choices button").forEach(button => {
      button.setAttribute("aria-pressed", "false");
      button.classList.remove("correct");
    });
    find("#feedback").textContent = "";
    find("#next").hidden = true;
    draw(0);
  });
  lab.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || button.getAttribute("aria-disabled") === "true") return;
    const {move, option} = button.dataset;
    if (move) draw({first: 0, prev: index - 1, next: index + 1, last: limit()}[move]);
    else if (option !== undefined) answer(button);
    else if (button.id === "restart") openStep(0);
    else if (button.id === "prev") openStep(stage - 1);
    else if (button.id === "next" && stage < 5) openStep(stage + 1);
    else if (button.id === "next") {
      const proof = document.getElementById("proof");
      proof.open = true;
      proof.querySelector("summary").focus();
      proof.scrollIntoView();
    }
  });
  openStep(0, false);
})();
