
// Check Auth first
Auth.checkAuth();

const videoElement = document.getElementsByClassName('input_video')[0];
const canvasElement = document.getElementsByClassName('output_canvas')[0];
const canvasCtx = canvasElement.getContext('2d');
const loadingElement = document.getElementById('loading');

const statusElement = document.getElementById('posture-status');
const primaryAngleElement = document.getElementById('knee-angle');
const secondaryAngleElement = document.getElementById('hip-angle');
const depthElement = document.getElementById('squat-depth');
const repCountElement = document.getElementById('rep-count');
const feedbackList = document.getElementById('feedback-list');
const endWorkoutBtn = document.getElementById('end-workout-btn');
const exerciseTitleElement = document.getElementById('exercise-title');
const visualGuideElement = document.getElementById('visual-guide');
const guideImageElement = document.getElementById('guide-image');

// Get Selected Exercise
const currentExercise = localStorage.getItem('currentExercise') || 'squat';
exerciseTitleElement.textContent = `${currentExercise.charAt(0).toUpperCase() + currentExercise.slice(1)} Analysis`;

// State variables
let repCount = 0;
let exerciseState = 'UP'; // UP, DOWN
let lastFeedbackTime = 0;
const FEEDBACK_COOLDOWN = 3000; // 3 seconds between audio alerts
let badFormStartTime = 0;

// Audio Synthesis
const synth = window.speechSynthesis;

function speak(text) {
    if (Date.now() - lastFeedbackTime < FEEDBACK_COOLDOWN) return;
    if (synth.speaking) return;

    const utterThis = new SpeechSynthesisUtterance(text);
    synth.speak(utterThis);
    lastFeedbackTime = Date.now();
}

function calculateAngle(a, b, c) {
    const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
    let angle = Math.abs(radians * 180.0 / Math.PI);
    if (angle > 180.0) angle = 360 - angle;
    return angle;
}

function showVisualGuide(show) {
    if (show) {
        visualGuideElement.style.display = 'block';
        guideImageElement.src = `assets/${currentExercise}_guide.png`;
    } else {
        visualGuideElement.style.display = 'none';
    }
}

function analyzeSquat(landmarks) {
    const hip = landmarks[23];
    const knee = landmarks[25];
    const ankle = landmarks[27];
    const shoulder = landmarks[11];

    if (!hip || !knee || !ankle || !shoulder) return;

    const kneeAngle = calculateAngle(hip, knee, ankle);
    const hipAngle = calculateAngle(shoulder, hip, knee);

    primaryAngleElement.textContent = Math.round(kneeAngle) + '°';
    secondaryAngleElement.textContent = Math.round(hipAngle) + '°';

    let depth = Math.max(0, Math.min(100, (180 - kneeAngle) / (180 - 70) * 100));
    depthElement.textContent = Math.round(depth) + '%';

    let statusText = "Standing";
    let statusClass = "";
    let tips = [];
    let isBadForm = false;

    if (kneeAngle > 160) {
        statusText = "Standing";
        if (exerciseState === 'DOWN') {
            exerciseState = 'UP';
            repCount++;
            repCountElement.textContent = repCount;
            speak("Good job");
        }
    } else if (kneeAngle < 100) {
        statusText = "Squatting";
        exerciseState = 'DOWN';

        if (kneeAngle < 80) {
            statusText = "Deep Squat";
            statusClass = "status-good";
            tips.push("Great depth!");
        } else {
            statusText = "Go Lower";
            statusClass = "status-bad";
            tips.push("Push hips back and down.");
            isBadForm = true;
        }

        if (hipAngle < 45) {
            tips.push("Keep your chest up!");
            statusClass = "status-bad";
            speak("Keep your chest up");
            isBadForm = true;
        }
    } else {
        statusText = exerciseState === 'UP' ? "Descending" : "Ascending";
    }

    updateUI(statusText, statusClass, tips, isBadForm);
}

function analyzePushup(landmarks) {
    const shoulder = landmarks[11];
    const elbow = landmarks[13];
    const wrist = landmarks[15];
    const hip = landmarks[23];
    const ankle = landmarks[27];

    if (!shoulder || !elbow || !wrist || !hip || !ankle) return;

    const elbowAngle = calculateAngle(shoulder, elbow, wrist);
    const bodyAngle = calculateAngle(shoulder, hip, ankle); // Should be ~180

    primaryAngleElement.textContent = Math.round(elbowAngle) + '°';
    secondaryAngleElement.textContent = Math.round(bodyAngle) + '°';

    // Depth based on elbow angle (180 is up, 90 is down)
    let depth = Math.max(0, Math.min(100, (180 - elbowAngle) / (180 - 70) * 100));
    depthElement.textContent = Math.round(depth) + '%';

    let statusText = "Up";
    let statusClass = "";
    let tips = [];
    let isBadForm = false;

    // Body alignment check
    if (bodyAngle < 160) {
        tips.push("Keep your body straight!");
        statusClass = "status-bad";
        speak("Keep your body straight");
        isBadForm = true;
    }

    if (elbowAngle > 160) {
        statusText = "Up";
        if (exerciseState === 'DOWN') {
            exerciseState = 'UP';
            repCount++;
            repCountElement.textContent = repCount;
            speak("Good job");
        }
    } else if (elbowAngle < 90) {
        statusText = "Down";
        exerciseState = 'DOWN';
        statusClass = isBadForm ? "status-bad" : "status-good";
        if (!isBadForm) tips.push("Good depth!");
    } else {
        statusText = exerciseState === 'UP' ? "Descending" : "Ascending";
    }

    updateUI(statusText, statusClass, tips, isBadForm);
}

function analyzeDeadlift(landmarks) {
    const shoulder = landmarks[11];
    const hip = landmarks[23];
    const knee = landmarks[25];
    const ankle = landmarks[27];

    if (!shoulder || !hip || !knee || !ankle) return;

    const hipAngle = calculateAngle(shoulder, hip, knee);
    const kneeAngle = calculateAngle(hip, knee, ankle);

    primaryAngleElement.textContent = Math.round(hipAngle) + '°';
    secondaryAngleElement.textContent = Math.round(kneeAngle) + '°';

    // Depth/Progress based on hip extension (standing up)
    let progress = Math.max(0, Math.min(100, (hipAngle - 45) / (170 - 45) * 100));
    depthElement.textContent = Math.round(progress) + '%';

    let statusText = "Standing";
    let statusClass = "";
    let tips = [];
    let isBadForm = false;

    if (hipAngle > 160 && kneeAngle > 160) {
        statusText = "Standing";
        if (exerciseState === 'DOWN') {
            exerciseState = 'UP';
            repCount++;
            repCountElement.textContent = repCount;
            speak("Good lift");
        }
    } else if (hipAngle < 100) {
        statusText = "Down";
        exerciseState = 'DOWN';

        // Simplified back check
        if (hip.y < shoulder.y) {
            tips.push("Lower your hips!");
            statusClass = "status-bad";
            isBadForm = true;
        }
    } else {
        statusText = exerciseState === 'UP' ? "Lowering" : "Lifting";
    }

    updateUI(statusText, statusClass, tips, isBadForm);
}

function analyzeBenchPress(landmarks) {
    const shoulder = landmarks[11];
    const elbow = landmarks[13];
    const wrist = landmarks[15];

    if (!shoulder || !elbow || !wrist) return;

    const elbowAngle = calculateAngle(shoulder, elbow, wrist);

    primaryAngleElement.textContent = Math.round(elbowAngle) + '°';
    secondaryAngleElement.textContent = '-';

    // Depth based on elbow angle
    let depth = Math.max(0, Math.min(100, (180 - elbowAngle) / (180 - 70) * 100));
    depthElement.textContent = Math.round(depth) + '%';

    let statusText = "Up";
    let statusClass = "";
    let tips = [];
    let isBadForm = false;

    if (elbowAngle > 160) {
        statusText = "Up";
        if (exerciseState === 'DOWN') {
            exerciseState = 'UP';
            repCount++;
            repCountElement.textContent = repCount;
            speak("Good press");
        }
    } else if (elbowAngle < 90) {
        statusText = "Down";
        exerciseState = 'DOWN';
        statusClass = "status-good";
    } else {
        statusText = exerciseState === 'UP' ? "Lowering" : "Pressing";
    }

    updateUI(statusText, statusClass, tips, isBadForm);
}

function analyzeShoulderPress(landmarks) {
    const shoulder = landmarks[11];
    const elbow = landmarks[13];
    const wrist = landmarks[15];

    if (!shoulder || !elbow || !wrist) return;

    const elbowAngle = calculateAngle(shoulder, elbow, wrist);

    primaryAngleElement.textContent = Math.round(elbowAngle) + '°';
    secondaryAngleElement.textContent = '-';

    let progress = Math.max(0, Math.min(100, (elbowAngle - 60) / (170 - 60) * 100));
    depthElement.textContent = Math.round(progress) + '%';

    let statusText = "Down";
    let statusClass = "";
    let tips = [];
    let isBadForm = false;

    if (elbowAngle > 160) {
        statusText = "Up";
        if (exerciseState === 'DOWN') {
            exerciseState = 'UP';
            repCount++;
            repCountElement.textContent = repCount;
            speak("Good press");
        }
    } else if (elbowAngle < 90) {
        statusText = "Down";
        exerciseState = 'DOWN';
        statusClass = "status-good";
    } else {
        statusText = exerciseState === 'UP' ? "Lowering" : "Pressing";
    }

    updateUI(statusText, statusClass, tips, isBadForm);
}

function analyzeLunges(landmarks) {
    const hip = landmarks[23];
    const knee = landmarks[25];
    const ankle = landmarks[27];

    if (!hip || !knee || !ankle) return;

    const kneeAngle = calculateAngle(hip, knee, ankle);

    primaryAngleElement.textContent = Math.round(kneeAngle) + '°';
    secondaryAngleElement.textContent = '-';

    let depth = Math.max(0, Math.min(100, (180 - kneeAngle) / (180 - 90) * 100));
    depthElement.textContent = Math.round(depth) + '%';

    let statusText = "Standing";
    let statusClass = "";
    let tips = [];
    let isBadForm = false;

    if (kneeAngle > 160) {
        statusText = "Standing";
        if (exerciseState === 'DOWN') {
            exerciseState = 'UP';
            repCount++;
            repCountElement.textContent = repCount;
            speak("Good lunge");
        }
    } else if (kneeAngle < 100) {
        statusText = "Lunging";
        exerciseState = 'DOWN';
        statusClass = "status-good";
    } else {
        statusText = exerciseState === 'UP' ? "Descending" : "Ascending";
    }

    updateUI(statusText, statusClass, tips, isBadForm);
}

function analyzePlank(landmarks) {
    const shoulder = landmarks[11];
    const hip = landmarks[23];
    const ankle = landmarks[27];

    if (!shoulder || !hip || !ankle) return;

    const bodyAngle = calculateAngle(shoulder, hip, ankle);

    primaryAngleElement.textContent = Math.round(bodyAngle) + '°';
    secondaryAngleElement.textContent = '-';
    depthElement.textContent = '-';

    let statusText = "Hold";
    let statusClass = "status-good";
    let tips = [];
    let isBadForm = false;

    if (bodyAngle < 160) {
        statusText = "Fix Form";
        statusClass = "status-bad";
        tips.push("Keep your body straight!");
        isBadForm = true;
    }

    updateUI(statusText, statusClass, tips, isBadForm);
}

function analyzeBicepCurl(landmarks) {
    const shoulder = landmarks[11];
    const elbow = landmarks[13];
    const wrist = landmarks[15];

    if (!shoulder || !elbow || !wrist) return;

    const elbowAngle = calculateAngle(shoulder, elbow, wrist);

    primaryAngleElement.textContent = Math.round(elbowAngle) + '°';
    secondaryAngleElement.textContent = '-';

    let progress = Math.max(0, Math.min(100, (180 - elbowAngle) / (180 - 30) * 100));
    depthElement.textContent = Math.round(progress) + '%';

    let statusText = "Down";
    let statusClass = "";
    let tips = [];
    let isBadForm = false;

    if (elbowAngle > 160) {
        statusText = "Down";
        if (exerciseState === 'UP') {
            exerciseState = 'DOWN';
            repCount++;
            repCountElement.textContent = repCount;
            speak("Good curl");
        }
    } else if (elbowAngle < 50) {
        statusText = "Up";
        exerciseState = 'UP';
        statusClass = "status-good";
    } else {
        statusText = exerciseState === 'DOWN' ? "Curling" : "Lowering";
    }

    updateUI(statusText, statusClass, tips, isBadForm);
}

function updateUI(statusText, statusClass, tips, isBadForm) {
    statusElement.textContent = statusText;
    statusElement.className = "status-indicator " + statusClass;

    feedbackList.innerHTML = "";
    tips.forEach(tip => {
        const li = document.createElement('li');
        li.textContent = tip;
        if (!isBadForm) {
            li.className = 'tip-good';
        }
        feedbackList.appendChild(li);
    });

    // Visual Guide Logic
    if (isBadForm) {
        if (badFormStartTime === 0) badFormStartTime = Date.now();
        if (Date.now() - badFormStartTime > 2000) { // Show after 2 seconds of bad form
            showVisualGuide(true);
        }
    } else {
        badFormStartTime = 0;
        showVisualGuide(false);
    }
}

function onResults(results) {
    loadingElement.style.display = 'none';
    canvasElement.width = videoElement.videoWidth;
    canvasElement.height = videoElement.videoHeight;

    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

    if (results.poseLandmarks) {
        drawConnectors(canvasCtx, results.poseLandmarks, POSE_CONNECTIONS, { color: '#00d2ff', lineWidth: 4 });
        drawLandmarks(canvasCtx, results.poseLandmarks, { color: '#ffffff', lineWidth: 2, radius: 5 });

        if (currentExercise === 'squat') {
            analyzeSquat(results.poseLandmarks);
        } else if (currentExercise === 'pushup') {
            analyzePushup(results.poseLandmarks);
        } else if (currentExercise === 'deadlift') {
            analyzeDeadlift(results.poseLandmarks);
        } else if (currentExercise === 'benchpress') {
            analyzeBenchPress(results.poseLandmarks);
        } else if (currentExercise === 'shoulderpress') {
            analyzeShoulderPress(results.poseLandmarks);
        } else if (currentExercise === 'lunges') {
            analyzeLunges(results.poseLandmarks);
        } else if (currentExercise === 'plank') {
            analyzePlank(results.poseLandmarks);
        } else if (currentExercise === 'bicepcurl') {
            analyzeBicepCurl(results.poseLandmarks);
        }
    }
    canvasCtx.restore();
}

// End Workout Handler
endWorkoutBtn.addEventListener('click', () => {
    const user = Auth.getCurrentUser();
    if (user && repCount > 0) {
        const newTotalSquats = (user.stats.totalSquats || 0) + repCount; // Keep for legacy, but we use history now
        const newTotalSessions = (user.stats.totalSessions || 0) + 1;

        // Create history entry
        const historyEntry = {
            id: Date.now(),
            date: new Date().toISOString(),
            exercise: currentExercise,
            reps: repCount
        };

        const currentHistory = user.history || [];
        const newHistory = [historyEntry, ...currentHistory];

        Auth.updateUser({
            stats: {
                totalSquats: newTotalSquats,
                totalSessions: newTotalSessions,
                lastSessionDate: new Date().toISOString()
            },
            history: newHistory
        });
    }
    window.location.href = 'dashboard.html';
});

const pose = new Pose({
    locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
    }
});

pose.setOptions({
    modelComplexity: 1,
    smoothLandmarks: true,
    enableSegmentation: false,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
});

pose.onResults(onResults);

const camera = new Camera(videoElement, {
    onFrame: async () => {
        await pose.send({ image: videoElement });
    },
    width: 1280,
    height: 720
});

camera.start();

