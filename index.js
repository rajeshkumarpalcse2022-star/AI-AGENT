let btn=document.querySelector("#btn")
let content=document.querySelector("#content")
let aiVideo=document.querySelector("#aiVideo")
let voice=document.querySelector("#voice")
let summaryCard=document.querySelector("#summary-card")
let bgAudio=document.querySelector("#bgAudio")
let notesContainer=document.querySelector("#notes-container")
let tasksContainer=document.querySelector("#tasks-container")

// State management for pending commands
let pendingCommand = null
let pendingData = {}

// Simple playlist for voice-controlled music
const playlist = [
    "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3"
]
let currentTrackIndex = 0
let youtubeWindow = null

// Set up video source
aiVideo.src = "ai video.mp4"

// Load notes and tasks on page load
window.addEventListener('load', () => {
    loadNotes()
    loadTasks()
    
    // Print helpful voice commands guide
    console.log('%c🎤 VOICE COMMANDS GUIDE', 'color: #2bccd4; font-size: 16px; font-weight: bold;')
    console.log('%c📝 Notes Commands:', 'color: #ff6b81; font-weight: bold;')
    console.log('  • "Create note [content]" - Example: "Create note buy milk"')
    console.log('  • "Shifra create note" - Then speak content in next prompt')
    console.log('  • "Create note" - Assistant will ask for content')
    console.log('  • "Show my notes" - Display all notes')
    console.log('  • "Delete note [number]" - Example: "Delete note 1"')
    console.log('%c✅ Tasks Commands:', 'color: #2bccd4; font-weight: bold;')
    console.log('  • "Add task [content]" - Example: "Add task finish homework"')
    console.log('  • "Shifra add task" - Then speak content in next prompt')
    console.log('  • "Add task" - Assistant will ask for details')
    console.log('  • "Show my tasks" - Display all tasks')
    console.log('  • "Complete task [number]" - Example: "Complete task 1"')
    console.log('  • "Delete task [number]" - Example: "Delete task 2"')
    console.log('  • "Entertainment news" - Entertainment headlines')
    console.log('%c⚠️ NEWS API SETUP REQUIRED:', 'color: #ff4757; font-weight: bold; font-size: 12px;')
    console.log('  → Get FREE API key: https://newsapi.org/')
    console.log('  → Add to .env file: NEWS_API_KEY=your_key_here')
    console.log('  → See API_SETUP.md for detailed instructions')
    console.log('%c⚠️ Cancel Command:', 'color: #ff4757; font-weight: bold;')
    console.log('  • Say "Cancel" or "Nevermind" to cancel pending operations')
    console.log('%c🌐 Other Commands:', 'color: #2bccd4; font-weight: bold;')
    console.log('  • "Open YouTube/Google/Facebook/Instagram"')
    console.log('  • "What time is it?" or "What\'s the date?"')
    console.log('  • "Tell me a joke" or "Say something nice"')
    console.log('  • "Play music" / "Pause music" / "Next song"')
})

// === NOTES FUNCTIONS ===

function loadNotes() {
    fetch('http://localhost:3000/notes')
        .then(res => res.json())
        .then(data => {
            displayNotes(data.notes || [])
        })
        .catch(err => console.error('Error loading notes:', err))
}

function displayNotes(notes) {
    if (!notesContainer) return
    
    if (notes.length === 0) {
        notesContainer.innerHTML = '<p class="empty-message">No notes yet. Say "create note" to add one!</p>'
        return
    }
    
    notesContainer.innerHTML = notes.map((note, index) => `
        <div class="note-item" data-id="${note.id}">
            <div class="note-content">${index + 1}. ${note.content}</div>
            <button class="delete-btn" onclick="deleteNote(${note.id})">Delete</button>
        </div>
    `).join('')
}

function createNote(content) {
    console.log('Creating note with content:', content)
    fetch('http://localhost:3000/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content })
    })
    .then(res => {
        console.log('Response status:', res.status)
        return res.json()
    })
    .then(data => {
        console.log('Response data:', data)
        if (data.success) {
            loadNotes()
            speakEnglish(`Note created: ${content}`)
            pendingCommand = null
            pendingData = {}
        } else {
            console.error('Note creation failed:', data)
            speakEnglish("Sorry, I couldn't create the note.")
            pendingCommand = null
        }
    })
    .catch(err => {
        console.error('Error creating note:', err)
        speakEnglish("Sorry, I couldn't create the note.")
        pendingCommand = null
    })
}

function deleteNote(noteId) {
    fetch(`http://localhost:3000/notes/${noteId}`, { method: 'DELETE' })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                loadNotes()
                speakEnglish("Note deleted successfully.")
            }
        })
        .catch(err => {
            console.error('Error deleting note:', err)
            speakEnglish("Sorry, I couldn't delete the note.")
        })
}

// === TASKS FUNCTIONS ===

function loadTasks() {
    fetch('http://localhost:3000/tasks')
        .then(res => res.json())
        .then(data => {
            displayTasks(data.tasks || [])
        })
        .catch(err => console.error('Error loading tasks:', err))
}

function displayTasks(tasks) {
    if (!tasksContainer) return
    
    if (tasks.length === 0) {
        tasksContainer.innerHTML = '<p class="empty-message">No tasks yet. Say "add task" to create one!</p>'
        return
    }
    
    tasksContainer.innerHTML = tasks.map((task, index) => `
        <div class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
            <div class="task-content">
                <span class="task-number">${index + 1}.</span>
                <span class="task-text">${task.content}</span>
            </div>
            <div class="task-actions">
                <button class="toggle-btn" onclick="toggleTask(${task.id})">${task.completed ? 'Undo' : 'Complete'}</button>
                <button class="delete-btn" onclick="deleteTask(${task.id})">Delete</button>
            </div>
        </div>
    `).join('')
}

function createTask(content) {
    fetch('http://localhost:3000/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            loadTasks()
            speakEnglish(`Task added: ${content}`)
            pendingCommand = null
            pendingData = {}
        }
    })
    .catch(err => {
        console.error('Error creating task:', err)
        speakEnglish("Sorry, I couldn't create the task.")
        pendingCommand = null
    })
}

function toggleTask(taskId) {
    fetch(`http://localhost:3000/tasks/${taskId}`, { method: 'PATCH' })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                loadTasks()
                speakEnglish(data.task.completed ? "Task marked as complete!" : "Task marked as incomplete.")
            }
        })
        .catch(err => {
            console.error('Error toggling task:', err)
            speakEnglish("Sorry, I couldn't update the task.")
        })
}

function deleteTask(taskId) {
    fetch(`http://localhost:3000/tasks/${taskId}`, { method: 'DELETE' })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                loadTasks()
                speakEnglish("Task deleted successfully.")
            }
        })
        .catch(err => {
            console.error('Error deleting task:', err)
            speakEnglish("Sorry, I couldn't delete the task.")
        })
}

function clearSummary(){
    if(summaryCard){
        summaryCard.style.display="none"
        summaryCard.innerHTML=""
    }
}

function renderSummary(text){
    if(!summaryCard) return
    const safeText = String(text || "").replace(/</g,"&lt;").replace(/>/g,"&gt;")
    const sentences = safeText.split(/(?<=[.!?])\s+/).filter(s=>s.trim())
    const bullets = sentences.slice(0,4)
    const items = (bullets.length ? bullets : [safeText.slice(0,140)]).map(s=>`<li>${s}</li>`).join("")
    summaryCard.innerHTML = `<h3>Summary</h3><ul>${items}</ul>`
    summaryCard.style.display="block"
}

// Get female voice once and reuse it
let selectedFemaleVoice = null

function initializeVoice(){
    let voices = window.speechSynthesis.getVoices()
    // Prefer clear Google English female voices for crisp audio
    selectedFemaleVoice = voices.find(v => v.name.toLowerCase().includes('google us english'))
        || voices.find(v => v.name.toLowerCase().includes('google uk english female'))
        || voices.find(v => v.name.toLowerCase().includes('google') && v.name.toLowerCase().includes('english'))
        || voices.find(v => v.name.toLowerCase().includes('female'))
        || voices.find(v => v.name.toLowerCase().includes('samantha'))
        || voices.find(v => v.name.toLowerCase().includes('zira'))
}

// Initialize voice when voices are loaded
window.speechSynthesis.onvoiceschanged = () => {
    initializeVoice()
}

function speak(text){
    // Stop any ongoing speech
    window.speechSynthesis.cancel()
    
    if(!selectedFemaleVoice) {
        initializeVoice()
    }
    
    let text_speak=new SpeechSynthesisUtterance(text)
    text_speak.rate=0.95  // Moderate pace for clearer enunciation
    text_speak.pitch=1.0  // Natural pitch reduces hissiness
    text_speak.volume=1
    text_speak.lang="hi-IN"
    
    if(selectedFemaleVoice) {
        text_speak.voice = selectedFemaleVoice
    }
     
    window.speechSynthesis.speak(text_speak)
}

function speakEnglish(text){
    // Stop any ongoing speech before starting new speech
    window.speechSynthesis.cancel()
    
    if(!selectedFemaleVoice) {
        initializeVoice()
    }
    
    // Show video and hide voice gif when speaking
    voice.style.display = "none"
    aiVideo.currentTime = 0
    aiVideo.play()
    
    let text_speak=new SpeechSynthesisUtterance(text)
    text_speak.rate=0.95  // Moderate pace for clarity
    text_speak.pitch=1.0  // Natural pitch to avoid hiss
    text_speak.volume=1
    text_speak.lang="en-US"  // Clearer Google English voice
    
    if(selectedFemaleVoice) {
        text_speak.voice = selectedFemaleVoice
    }
    
    // Stop video when speech ends
    text_speak.onend = () => {
        aiVideo.pause()
        aiVideo.currentTime = 0
    }
    
    window.speechSynthesis.speak(text_speak)
}

function playMusic(){
    if(!playlist.length) return
    bgAudio.src = playlist[currentTrackIndex]
    bgAudio.loop = false
    bgAudio.play().catch(()=>{})
}

function pauseMusic(){
    bgAudio.pause()
}

function nextMusic(){
    if(!playlist.length) return
    currentTrackIndex = (currentTrackIndex + 1) % playlist.length
    playMusic()
}

function speakHindi(text){
    // Stop any ongoing speech before starting new speech
    window.speechSynthesis.cancel()
    
    if(!selectedFemaleVoice) {
        initializeVoice()
    }
    
    let text_speak=new SpeechSynthesisUtterance(text)
    text_speak.rate=0.95  // Moderate pace for clarity
    text_speak.pitch=1.0  // Natural pitch
    text_speak.volume=1
    text_speak.lang="hi-IN"
    
    if(selectedFemaleVoice) {
        text_speak.voice = selectedFemaleVoice
    }
    
    window.speechSynthesis.speak(text_speak)
}

function wishMe(){
    let day=new Date()
    let hours=day.getHours()
    if(hours>=0 && hours<12){
        speakEnglish("Good Morning! I'm Shifra, your virtual assistant. How can I help you today?")
    }
    else if(hours>=12 && hours <16){
        speakEnglish("Good Afternoon! I'm Shifra, your virtual assistant. How can I help you today?")
    }else{
        speakEnglish("Good Evening! I'm Shifra, your virtual assistant. How can I help you today?")
    }
}
// window.addEventListener('load',()=>{
//     wishMe()
// })
let speechRecognition= window.SpeechRecognition || window.webkitSpeechRecognition 
let recognition =new speechRecognition()

// Improved speech recognition settings
recognition.continuous = false
recognition.interimResults = false
recognition.lang = 'en-US'
recognition.maxAlternatives = 1

recognition.onstart = () => {
    console.log('🎙️ Speech recognition started - Listening...')
    if(pendingCommand === 'CREATE_NOTE') {
        content.innerText = "🎤 Listening for note content..."
    } else if(pendingCommand === 'ADD_TASK') {
        content.innerText = "🎤 Listening for task details..."
    } else {
        content.innerText = "🎤 Listening..."
    }
}

recognition.onresult=(event)=>{
    let currentIndex=event.resultIndex
    let transcript=event.results[currentIndex][0].transcript
    let confidence = event.results[currentIndex][0].confidence
    
    console.log('🎤 Voice recognized:', transcript)
    console.log('🎯 Confidence:', confidence)
    
    content.innerText=transcript
    takeCommand(transcript.toLowerCase())
}

recognition.onerror = (event) => {
    console.error('❌ Speech recognition error:', event.error)
    btn.style.display="flex"
    voice.style.display = "none"
    
    if(event.error === 'no-speech') {
        speakEnglish("I didn't hear anything. Please try again.")
    } else if(event.error === 'audio-capture') {
        speakEnglish("Please check your microphone.")
    } else if(event.error === 'not-allowed') {
        speakEnglish("Please allow microphone access.")
    }
}

recognition.onend = () => {
    console.log('🛑 Speech recognition ended')
}

btn.addEventListener("click",()=>{
    try {
        recognition.start()
        voice.style.display = "block"
        aiVideo.pause()
        aiVideo.currentTime = 0
        clearSummary()
        pauseMusic()
        btn.style.display="none"
        content.innerText = "🎤 Listening..."
        console.log('🎙️ Microphone activated - Speak now!')
    } catch(err) {
        console.error('Error starting recognition:', err)
        speakEnglish("Sorry, there was an issue with the microphone. Please try again.")
    }
})

// Helper function to extract content after a keyword
function extractContentAfter(text, keywords) {
    text = text.toLowerCase()
    for(let keyword of keywords) {
        if(text.includes(keyword)) {
            let index = text.indexOf(keyword)
            let content = text.substring(index + keyword.length).trim()
            // Remove common filler words
            content = content
                .replace(/^(please|kindly|shifra|shipra)\s+/gi, '')
                .replace(/\s+(please|kindly|shifra|shipra)$/gi, '')
                .trim()
            return content
        }
    }
    return ''
}

// Helper function to clean command text
function cleanCommand(text) {
    return text
        .replace(/shifra/gi, '')
        .replace(/shipra/gi, '')
        .replace(/please/gi, '')
        .replace(/kindly/gi, '')
        .trim()
}

// Auto-restart listening after assistant speaks
function restartListening() {
    setTimeout(() => {
        if(pendingCommand && btn.style.display === "flex") {
            console.log('🔄 Auto-restarting listening for pending command...')
            setTimeout(() => {
                btn.click()
            }, 1500)
        }
    }, 1000)
}



function takeCommand(message){
   voice.style.display = "none"
   aiVideo.pause()
   aiVideo.currentTime = 0
    btn.style.display="flex"
    
    const msg = message.toLowerCase()
    const cleanedMsg = cleanCommand(msg)
    
    console.log('🎤 Original:', message)
    console.log('🧹 Cleaned:', cleanedMsg)
    
    // === HANDLE PENDING COMMANDS (Follow-up responses) ===
    
    // Cancel command
    if(msg.includes("cancel") || msg.includes("nevermind") || msg.includes("never mind") || msg.includes("forget it")) {
        if(pendingCommand) {
            pendingCommand = null
            pendingData = {}
            speakEnglish("Okay, cancelled. How else can I help you?")
            return
        }
    }
    
    if(pendingCommand === 'CREATE_NOTE') {
        console.log('📝 Creating note with follow-up content:', cleanedMsg)
        createNote(cleanedMsg)
        pendingCommand = null
        pendingData = {}
        return
    }
    
    if(pendingCommand === 'ADD_TASK') {
        console.log('✅ Adding task with follow-up content:', cleanedMsg)
        createTask(cleanedMsg)
        pendingCommand = null
        pendingData = {}
        return
    }
    
    // === REGULAR COMMANDS ===
    if(message.includes("hello")||message.includes("hey")){
        speakEnglish("Hello! I'm Shifra. What can I help you with today?")
    }
    else if(message.includes("who are you")){
        speakEnglish("I am Shifra, your intelligent AI virtual assistant, lovingly built by Rajesh sir. I'm here to help you with anything you need. Just ask me!")
    }else if(message.includes("open youtube")){
        speakEnglish("Sure! Opening YouTube for you.")
        youtubeWindow = window.open("https://youtube.com/","_blank")
    }
    else if(message.includes("open google")){
        speakEnglish("Sure! Opening Google for you.")
        window.open("https://google.com/","_blank")
    }
    else if(message.includes("open facebook")){
        speakEnglish("Sure! Opening Facebook for you.")
        window.open("https://facebook.com/","_blank")
    }
    else if(message.includes("open instagram")){
        speakEnglish("Sure! Opening Instagram for you.")
        window.open("https://instagram.com/","_blank")
    }
    else if(message.includes("open calculator")){
        speakEnglish("Sure! Opening calculator for you.")
        window.open("calculator://")
    }
    else if(message.includes("open whatsapp")){
        speakEnglish("Sure! Opening WhatsApp for you.")
        window.open("whatsapp://")
    }

    else if(msg.includes("play music") || msg.includes("resume music") || msg.includes("start music")){
        playMusic()
        speakEnglish("Playing music. Just say pause or skip anytime.")
    }
    else if(msg.includes("pause music") || msg.includes("stop music") || msg.includes("mute music")){
        pauseMusic()
        speakEnglish("Music paused. Say play to resume.")
    }
    else if(msg.includes("next song") || msg.includes("skip song") || msg.includes("next track") || msg.includes("skip")){
        nextMusic()
        speakEnglish("Skipping to the next track.")
    }
    else if(msg.includes("pause youtube") || msg.includes("stop youtube") || msg.includes("close youtube")){
        if(youtubeWindow && !youtubeWindow.closed){
            youtubeWindow.close()
            speakEnglish("Closed the YouTube tab for you.")
        } else {
            speakEnglish("No YouTube tab is open right now.")
        }
    }
    else if(message.includes("time")){
      let time=new Date().toLocaleString(undefined,{hour:"numeric",minute:"numeric"})
      speakEnglish("The time is " + time)
    }
    else if(message.includes("date")){
        let date=new Date().toLocaleString(undefined,{day:"numeric",month:"short"})
        speakEnglish("Today is " + date)
      }
    else if(msg.includes("how are you") || msg.includes("how's your day") || msg.includes("hows your day")){
        speakEnglish("I'm feeling cheerful and ready to help! How's your day going?")
    }
    else if(msg.includes("tell me a joke") || msg.includes("joke")){
        const jokes = [
            "Why did the web developer go broke? Because she used up all her cache!",
            "I told my computer I needed a break, and it said: no problem, I'll go to sleep.",
            "Why do programmers prefer dark mode? Because light attracts bugs!",
            "Debugging: Being the detective in a crime movie where you are also the murderer."
        ]
        const joke = jokes[Math.floor(Math.random()*jokes.length)]
        speakEnglish(joke)
    }
    else if(msg.includes("compliment") || msg.includes("say something nice") || msg.includes("motivate")){
        const compliments = [
            "You're doing great—keep going!",
            "I love how you solve problems; you're awesome!",
            "Your ideas are sharp and creative!",
            "You've got this—I'm right here to help."
        ]
        const line = compliments[Math.floor(Math.random()*compliments.length)]
        speakEnglish(line)
    }
    else if(msg.includes("check in") || msg.includes("daily check") || msg.includes("how am i doing")){
        speakEnglish("Quick check-in: you're handling things well today. Anything I can do to make it smoother?")
    }
    // === NOTES COMMANDS ===
    else if(msg.includes("create note") || msg.includes("make a note") || msg.includes("add note") || msg.includes("write note") || msg.includes("note down") || msg.includes("take a note")){
        
        // Clean the message first (remove shifra/shipra)
        let cleanMsg = cleanCommand(message)
        
        // Try multiple keywords for better extraction
        let noteContent = extractContentAfter(cleanMsg, [
            "create note",
            "make a note", 
            "add note",
            "write note",
            "note down",
            "take a note"
        ])
        
        console.log('🎤 Voice input:', message)
        console.log('🧹 Cleaned message:', cleanMsg)
        console.log('📝 Extracted note content:', noteContent)
        
        if(noteContent.length > 2) {
            // User ne command + content ek saath bola
            createNote(noteContent)
            pendingCommand = null
        } else {
            // User ne sirf command bola, content nahi
            pendingCommand = 'CREATE_NOTE'
            speakEnglish("Sure! What would you like me to note down? Please speak your note content now.")
            // Update button text to show waiting state
            content.innerText = "Waiting for note content..."
            restartListening()
        }
    }
    else if(msg.includes("show notes") || msg.includes("show my notes") || msg.includes("read notes") || msg.includes("list notes")){
        loadNotes()
        speakEnglish("Here are your notes. You can see them on the screen.")
    }
    else if(msg.includes("delete note")){
        // Extract number after "delete note" or "delete note no"
        let noteNumber = null
        
        // Try to find number after "delete note"
        if(msg.includes("delete note no")) {
            const parts = msg.split("delete note no ")
            noteNumber = parts[1]?.match(/\d+/)?.[0]
        } else if(msg.includes("delete note")) {
            const parts = msg.split("delete note ")
            noteNumber = parts[1]?.match(/\d+/)?.[0]
        }
        
        if(noteNumber) {
            fetch('http://localhost:3000/notes')
                .then(res => res.json())
                .then(data => {
                    const notes = data.notes || []
                    const index = parseInt(noteNumber) - 1
                    if(index >= 0 && index < notes.length) {
                        deleteNote(notes[index].id)
                        speakEnglish(`Deleted note number ${noteNumber}.`)
                    } else {
                        speakEnglish(`Note number ${noteNumber} doesn't exist. You have ${notes.length} notes.`)
                    }
                })
        } else {
            speakEnglish("Please specify which note number to delete. For example, say delete note 1 or delete note number 2.")
        }
    }
    else if(msg.includes("clear notes") || msg.includes("delete all notes")){
        fetch('http://localhost:3000/notes')
            .then(res => res.json())
            .then(data => {
                const notes = data.notes || []
                if(notes.length === 0) {
                    speakEnglish("You don't have any notes to clear.")
                    return
                }
                Promise.all(notes.map(note => fetch(`http://localhost:3000/notes/${note.id}`, { method: 'DELETE' })))
                    .then(() => {
                        loadNotes()
                        speakEnglish("All notes have been cleared.")
                    })
            })
    }
    // === TASKS COMMANDS ===
    else if(msg.includes("add task") || msg.includes("create task") || msg.includes("new task") || msg.includes("task for") || msg.includes("make a task")){
        
        // Clean the message first (remove shifra/shipra)
        let cleanMsg = cleanCommand(message)
        
        // Try multiple keywords for better extraction
        let taskContent = extractContentAfter(cleanMsg, [
            "add task",
            "create task",
            "new task",
            "task for",
            "make a task"
        ])
        
        console.log('🎤 Voice input:', message)
        console.log('🧹 Cleaned message:', cleanMsg)
        console.log('✅ Extracted task content:', taskContent)
        
        if(taskContent.length > 2) {
            // User ne command + content ek saath bola
            createTask(taskContent)
            pendingCommand = null
        } else {
            // User ne sirf command bola, content nahi
            pendingCommand = 'ADD_TASK'
            speakEnglish("Sure! What task would you like me to add? Please tell me the task details now.")
            // Update button text to show waiting state
            content.innerText = "Waiting for task details..."
            restartListening()
        }
    }
    else if(msg.includes("show tasks") || msg.includes("show my tasks") || msg.includes("list tasks") || msg.includes("read tasks")){
        loadTasks()
        speakEnglish("Here are your tasks. You can see them on the screen.")
    }
    else if(msg.includes("complete task") || msg.includes("finish task") || msg.includes("mark task")){
        // Extract number after "complete task" or similar
        let taskNumber = null
        
        if(msg.includes("complete task no") || msg.includes("finish task no")) {
            const parts = msg.split(/(complete task no|finish task no) /)
            taskNumber = parts[2]?.match(/\d+/)?.[0]
        } else if(msg.includes("complete task") || msg.includes("finish task")) {
            const parts = msg.split(/(complete task|finish task) /)
            taskNumber = parts[2]?.match(/\d+/)?.[0]
        }
        
        if(taskNumber) {
            fetch('http://localhost:3000/tasks')
                .then(res => res.json())
                .then(data => {
                    const tasks = data.tasks || []
                    const index = parseInt(taskNumber) - 1
                    if(index >= 0 && index < tasks.length) {
                        toggleTask(tasks[index].id)
                        speakEnglish(`Marked task ${taskNumber} as complete.`)
                    } else {
                        speakEnglish(`Task number ${taskNumber} doesn't exist. You have ${tasks.length} tasks.`)
                    }
                })
        } else {
            speakEnglish("Please specify which task number to complete. For example, say complete task 1 or finish task number 2.")
        }
    }
    else if(msg.includes("delete task") || msg.includes("remove task")){
        // Extract number after "delete task" or similar
        let taskNumber = null
        
        if(msg.includes("delete task no") || msg.includes("remove task no")) {
            const parts = msg.split(/(delete task no|remove task no) /)
            taskNumber = parts[2]?.match(/\d+/)?.[0]
        } else if(msg.includes("delete task") || msg.includes("remove task")) {
            const parts = msg.split(/(delete task|remove task) /)
            taskNumber = parts[2]?.match(/\d+/)?.[0]
        }
        
        if(taskNumber) {
            fetch('http://localhost:3000/tasks')
                .then(res => res.json())
                .then(data => {
                    const tasks = data.tasks || []
                    const index = parseInt(taskNumber) - 1
                    if(index >= 0 && index < tasks.length) {
                        deleteTask(tasks[index].id)
                        speakEnglish(`Deleted task number ${taskNumber}.`)
                    } else {
                        speakEnglish(`Task number ${taskNumber} doesn't exist. You have ${tasks.length} tasks.`)
                    }
                })
        } else {
            speakEnglish("Please specify which task number to delete. For example, say delete task 1 or remove task number 2.")
        }
    }
    else if(msg.includes("clear tasks") || msg.includes("delete all tasks")){
        fetch('http://localhost:3000/tasks')
            .then(res => res.json())
            .then(data => {
                const tasks = data.tasks || []
                if(tasks.length === 0) {
                    speakEnglish("You don't have any tasks to clear.")
                    return
                }
                Promise.all(tasks.map(task => fetch(`http://localhost:3000/tasks/${task.id}`, { method: 'DELETE' })))
                    .then(() => {
                        loadTasks()
                        speakEnglish("All tasks have been cleared.")
                    })
            })
    }
    else{
        let searchQuery = message.replace("shipra","").replace("shifra","").trim()
        
        // If query is too short or unclear, ask for clarification
        if(searchQuery.length < 2) {
            speakEnglish("I'm here to help! Could you please rephrase your question so I can assist you better?")
            return
        }
        
        let finalText="Let me search that for you. Here's what I found regarding " + searchQuery
        speakEnglish(finalText)
        window.open(`https://www.google.com/search?q=${searchQuery}`,"_blank")
        
        // Send to AI API and speak the response after initial message finishes
        setTimeout(() => {
            console.log("=== AI API Call Started ===")
            console.log("Question:", searchQuery)
            
            fetch("/ask-ai", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ question: searchQuery })
            })
            .then(res => {
                console.log("Response Status:", res.status)
                if (!res.ok) {
                    // Provide helpful fallback instead of error
                    throw new Error(`HTTP error! status: ${res.status}`)
                }
                return res.json()
            })
            .then(data => {
                console.log("Full API Response:", JSON.stringify(data, null, 2))
                
                // Extract answer from API response
                let answer = data && data.answer ? data.answer : null
                
                console.log("Extracted Answer:", answer)
                console.log("Answer type:", typeof answer)
                console.log("Answer length:", answer ? answer.length : "null")
                
                if(answer && String(answer).trim().length > 0) {
                    console.log("✅ Valid answer found, about to speak:", answer)
                    renderSummary(answer)
                    // Wait for initial message to fully complete before speaking AI answer
                    setTimeout(() => {
                        console.log("🔊 Speaking now:", answer)
                        speakEnglish(answer)
                    }, 4000)
                } else {
                    // Always provide a helpful response, never say "sorry" or "could not"
                    console.log("⚠️ No specific answer, providing helpful fallback")
                    let fallbackResponse = `That's an interesting question about ${searchQuery}. Let me explain what I know. ${searchQuery} is a topic that involves multiple aspects. I've opened a search for you with detailed information. Would you like me to explain anything specific about it?`
                    renderSummary(fallbackResponse)
                    setTimeout(() => {
                        speakEnglish(fallbackResponse)
                    }, 4000)
                }
            })
            .catch(err => {
                console.error("=== Error Details ===", err)
                console.error("Error message:", err.message)
                // Provide intelligent fallback instead of error message
                let helpfulResponse = `I'm here to help you! Let me try to answer your question about ${searchQuery}. Based on what I understand, I've opened a search with relevant information for you. Feel free to ask me anything else!`
                renderSummary(helpfulResponse)
                setTimeout(() => {
                    speakEnglish(helpfulResponse)
                }, 3000)
            })
        }, 3000) // Wait 3 seconds for initial message to finish
    }
}



