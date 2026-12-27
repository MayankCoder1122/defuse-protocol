// Game state variables
let playerName = "";
let difficulty = "";
let timeLeft = 60;
let strikes = 0;
let maxStrikes = 3;
let gameRunning = false;

let serialNumber = "";
let correctWire = "";
let correctPin = "";

let mod1Cleared = false;
let mod2Cleared = false;
let mod3Cleared = false;

let voltagePos = 5;
let voltageDir = 1;
let voltageLocks = 0;

let timerLoop = null;
let voltageLoop = null;

// Setup form validation
document.getElementById("setupForm").addEventListener("submit", function (e) {
    e.preventDefault();

    let nameVal = document.getElementById("playerName").value.trim();
    let diffVal = document.getElementById("difficulty").value;
    let nameErr = document.getElementById("nameError");
    let diffErr = document.getElementById("diffError");

    nameErr.textContent = "";
    diffErr.textContent = "";
    let valid = true;

    if (nameVal === "") {
        nameErr.textContent = "Please enter your name.";
        valid = false;
    } else if (nameVal.length < 2 || nameVal.length > 18) {
        nameErr.textContent = "Name must be between 2 and 18 characters.";
        valid = false;
    } else if (!/^[A-Za-z0-9 -]+$/.test(nameVal)) {
        nameErr.textContent = "Use only letters, numbers, spaces, or hyphens.";
        valid = false;
    }

    if (diffVal === "") {
        diffErr.textContent = "Please select a difficulty level.";
        valid = false;
    }

    if (valid) {
        playerName = nameVal;
        difficulty = diffVal;
        startGame();
    }
});

// Generate random serial number and compute module answers
function generateSerialAndAnswers() {
    let letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    let firstLetter = letters[Math.floor(Math.random() * letters.length)];
    let firstDigit = Math.floor(Math.random() * 10);

    let suffix = "";
    for (let i = 0; i < 4; i++) {
        suffix += Math.floor(Math.random() * 10);
    }

    serialNumber = firstLetter + firstDigit + "-" + suffix;

    // Module 1 rule: 4-branch check using serial number
    let lastDigit = parseInt(suffix[3], 10);
    let isEven = (lastDigit % 2 === 0);
    let isVowel = "AEIOU".includes(firstLetter);

    if (isEven && isVowel) {
        correctWire = "red";
    } else if (isEven) {
        correctWire = "blue";
    } else if (firstDigit >= 5) {
        correctWire = "yellow";
    } else {
        correctWire = "green";
    }

    // Module 2 rule: reverse the 4-digit suffix
    correctPin = suffix.split("").reverse().join("");
}

// Start or restart a round
function startGame() {
    strikes = 0;
    mod1Cleared = false;
    mod2Cleared = false;
    mod3Cleared = false;
    voltageLocks = 0;
    voltagePos = 5;
    voltageDir = 1;
    gameRunning = true;

    let needleDelay = 20;
    if (difficulty === "easy") {
        timeLeft = 90;
        needleDelay = 26;
    } else if (difficulty === "medium") {
        timeLeft = 60;
        needleDelay = 19;
    } else {
        timeLeft = 45;
        needleDelay = 13;
    }

    generateSerialAndAnswers();
    resetUI();

    document.getElementById("hudPlayer").textContent = playerName;
    document.getElementById("hudSerial").textContent = serialNumber;
    updateTimerText();
    updateStrikes();

    document.getElementById("statusDot").className = "status-dot";
    document.getElementById("setupScreen").classList.add("hidden");
    document.getElementById("resultScreen").classList.add("hidden");
    document.getElementById("gameScreen").classList.remove("hidden");
    document.getElementById("toggleRulesBtn").classList.remove("hidden");

    addLog("Mission started (" + difficulty.toUpperCase() + "). Serial: " + serialNumber);

    clearInterval(timerLoop);
    timerLoop = setInterval(function () {
        timeLeft--;
        updateTimerText();

        if (timeLeft <= 0) {
            addLog("Timer reached 00:00.");
            endGame(false, "Time ran out before all modules were disarmed.");
        }
    }, 1000);

    clearInterval(voltageLoop);
    voltageLoop = setInterval(moveVoltageNeedle, needleDelay);
}

function resetUI() {
    // Reset wires
    let colors = ["red", "blue", "yellow", "green"];
    for (let i = 0; i < colors.length; i++) {
        let btn = document.getElementById("wire-" + colors[i]);
        btn.disabled = false;
        btn.classList.remove("cut");
    }
    setModuleDone(1, false);
    setMsg("mod1Msg", "", "");

    // Reset PIN module
    let pinField = document.getElementById("pinInput");
    pinField.value = "";
    pinField.disabled = false;
    document.getElementById("pinError").textContent = "";
    document.getElementById("verifyPinBtn").disabled = false;
    setKeypadDisabled(false);
    setModuleDone(2, false);
    setMsg("mod2Msg", "", "");

    // Reset voltage module
    document.getElementById("lockCount").textContent = "0 / 2";
    document.getElementById("lockDot1").classList.remove("locked");
    document.getElementById("lockDot2").classList.remove("locked");
    document.getElementById("lockVoltageBtn").disabled = false;
    document.getElementById("voltageNeedle").style.left = voltagePos + "%";
    document.getElementById("voltageValue").textContent = voltagePos + " V";
    setModuleDone(3, false);
    setMsg("mod3Msg", "", "");

    // Reset log and timer style
    document.getElementById("eventLog").innerHTML = "";
    document.getElementById("timerText").classList.remove("timer-low");
}

function setModuleDone(num, isDone) {
    let badge = document.getElementById("mod" + num + "Badge");
    let card = document.getElementById("mod" + num + "Card");
    if (isDone) {
        badge.textContent = "DEFUSED";
        badge.classList.add("done");
        card.classList.add("defused-card");
    } else {
        badge.textContent = "ARMED";
        badge.classList.remove("done");
        card.classList.remove("defused-card");
    }
}

function setMsg(id, text, type) {
    let el = document.getElementById(id);
    el.textContent = text;
    el.className = "mod-msg" + (type ? " " + type : "");
}

function formatTime(sec) {
    let m = Math.floor(sec / 60);
    let s = sec % 60;
    return (m < 10 ? "0" + m : m) + ":" + (s < 10 ? "0" + s : s);
}

function updateTimerText() {
    let el = document.getElementById("timerText");
    el.textContent = formatTime(timeLeft);
    if (timeLeft <= 15) {
        el.classList.add("timer-low");
    }
}

function updateStrikes() {
    for (let i = 1; i <= maxStrikes; i++) {
        let led = document.getElementById("strike" + i);
        if (i <= strikes) {
            led.classList.add("active");
        } else {
            led.classList.remove("active");
        }
    }
}

function addStrike(reason) {
    strikes++;
    updateStrikes();
    addLog("STRIKE " + strikes + "/" + maxStrikes + ": " + reason);

    if (strikes >= maxStrikes) {
        endGame(false, "Three strikes recorded. Device detonated.");
    }
}

function addLog(text) {
    let list = document.getElementById("eventLog");
    let li = document.createElement("li");
    li.textContent = "[" + formatTime(timeLeft) + "] " + text;
    list.prepend(li);
}

// Module 1: Wire Panel
function cutWire(color) {
    if (!gameRunning || mod1Cleared) return;

    let btn = document.getElementById("wire-" + color);
    btn.disabled = true;
    btn.classList.add("cut");

    if (color === correctWire) {
        mod1Cleared = true;
        setModuleDone(1, true);
        setMsg("mod1Msg", "Correct wire cut! Module 1 defused.", "ok");

        let colors = ["red", "blue", "yellow", "green"];
        for (let i = 0; i < colors.length; i++) {
            document.getElementById("wire-" + colors[i]).disabled = true;
        }

        addLog("Module 1 defused (" + color.toUpperCase() + " wire).");
        checkWin();
    } else {
        setMsg("mod1Msg", "Wrong wire! Check the rules again.", "err");
        addStrike("Cut wrong wire (" + color.toUpperCase() + ").");
    }
}

// Module 2: Override PIN with Keypad + Input Validation
function setKeypadDisabled(disabled) {
    let keys = document.querySelectorAll("#keypad .key-btn");
    for (let i = 0; i < keys.length; i++) {
        keys[i].disabled = disabled;
    }
}

function pressKey(num) {
    if (!gameRunning || mod2Cleared) return;
    let input = document.getElementById("pinInput");
    document.getElementById("pinError").textContent = "";
    if (input.value.length < 4) {
        input.value += num;
    }
}

function clearPin() {
    if (!gameRunning || mod2Cleared) return;
    document.getElementById("pinInput").value = "";
    document.getElementById("pinError").textContent = "";
}

function deletePin() {
    if (!gameRunning || mod2Cleared) return;
    let input = document.getElementById("pinInput");
    input.value = input.value.slice(0, -1);
    document.getElementById("pinError").textContent = "";
}

function verifyPin() {
    if (!gameRunning || mod2Cleared) return;

    let input = document.getElementById("pinInput");
    let entered = input.value.trim();
    let pinErr = document.getElementById("pinError");

    pinErr.textContent = "";
    setMsg("mod2Msg", "", "");

    // Input format validation (does not give a strike)
    if (entered === "") {
        pinErr.textContent = "Please enter the 4-digit PIN.";
        return;
    }
    if (!/^\d{4}$/.test(entered)) {
        pinErr.textContent = "Invalid format! Enter exactly 4 digits (0-9).";
        return;
    }

    if (entered === correctPin) {
        mod2Cleared = true;
        input.disabled = true;
        document.getElementById("verifyPinBtn").disabled = true;
        setKeypadDisabled(true);
        setModuleDone(2, true);
        setMsg("mod2Msg", "PIN accepted! Module 2 defused.", "ok");
        addLog("Module 2 defused (PIN verified).");
        checkWin();
    } else {
        input.value = "";
        setMsg("mod2Msg", "Wrong PIN. Reverse the last 4 digits.", "err");
        addStrike("Wrong PIN entered (" + entered + ").");
    }
}

document.getElementById("pinInput").addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
        e.preventDefault();
        verifyPin();
    }
});

// Module 3: Voltage Stabilizer
function moveVoltageNeedle() {
    if (!gameRunning || mod3Cleared) return;

    voltagePos += voltageDir * 2;
    if (voltagePos >= 96) {
        voltagePos = 96;
        voltageDir = -1;
    } else if (voltagePos <= 2) {
        voltagePos = 2;
        voltageDir = 1;
    }

    document.getElementById("voltageNeedle").style.left = voltagePos + "%";
    document.getElementById("voltageValue").textContent = voltagePos + " V";
}

function lockVoltage() {
    if (!gameRunning || mod3Cleared) return;

    // Safe zone is 38% to 62%
    if (voltagePos >= 38 && voltagePos <= 62) {
        voltageLocks++;
        document.getElementById("lockCount").textContent = voltageLocks + " / 2";
        document.getElementById("lockDot" + voltageLocks).classList.add("locked");

        if (voltageLocks >= 2) {
            mod3Cleared = true;
            clearInterval(voltageLoop);
            document.getElementById("lockVoltageBtn").disabled = true;
            setModuleDone(3, true);
            setMsg("mod3Msg", "Voltage stabilized! Module 3 defused.", "ok");
            addLog("Module 3 defused (2/2 voltage locks).");
            checkWin();
        } else {
            setMsg("mod3Msg", "Lock 1/2 done! Lock once more.", "ok");
            addLog("Voltage lock 1/2 achieved at " + voltagePos + "V.");
        }
    } else {
        setMsg("mod3Msg", "Missed safe zone (" + voltagePos + "V)!", "err");
        addStrike("Voltage lock missed at " + voltagePos + "V.");
    }
}

// Spacebar shortcut for voltage stabilizer
document.addEventListener("keydown", function (e) {
    if (e.code === "Space" && gameRunning && !mod3Cleared) {
        if (document.activeElement.tagName !== "INPUT") {
            e.preventDefault();
            lockVoltage();
        }
    }
});

function toggleRules() {
    let box = document.getElementById("rulesBox");
    let btn = document.getElementById("toggleRulesBtn");
    box.classList.toggle("hidden");
    btn.textContent = box.classList.contains("hidden") ? "Show Rules" : "Hide Rules";
}

function checkWin() {
    if (mod1Cleared && mod2Cleared && mod3Cleared) {
        endGame(true, "All three security modules were successfully disarmed.");
    }
}

function endGame(won, reason) {
    gameRunning = false;
    clearInterval(timerLoop);
    clearInterval(voltageLoop);

    let clearedCount = 0;
    if (mod1Cleared) clearedCount++;
    if (mod2Cleared) clearedCount++;
    if (mod3Cleared) clearedCount++;

    let heading = document.getElementById("resultHeading");
    heading.classList.remove("win-text", "lose-text");

    if (won) {
        heading.textContent = "BOMB DEFUSED";
        heading.classList.add("win-text");
        document.getElementById("statusDot").className = "status-dot green";
    } else {
        heading.textContent = "BOMB DETONATED";
        heading.classList.add("lose-text");
        document.getElementById("statusDot").className = "status-dot red";
    }

    document.getElementById("resultText").textContent = reason;
    document.getElementById("resPlayer").textContent = playerName;
    document.getElementById("resDiff").textContent = difficulty.toUpperCase();
    document.getElementById("resSerial").textContent = serialNumber;
    document.getElementById("resTime").textContent = formatTime(timeLeft);
    document.getElementById("resModules").textContent = clearedCount + " / 3";
    document.getElementById("resStrikes").textContent = strikes + " / " + maxStrikes;

    document.getElementById("gameScreen").classList.add("hidden");
    document.getElementById("toggleRulesBtn").classList.add("hidden");
    document.getElementById("resultScreen").classList.remove("hidden");
}

function goHome() {
    document.getElementById("resultScreen").classList.add("hidden");
    document.getElementById("setupScreen").classList.remove("hidden");
    document.getElementById("statusDot").className = "status-dot";
}
