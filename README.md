# SUTRA 1.2 (सूत्र)

Beyond Words. Connected by Understanding.

[Open SUTRA](https://mousmithakur22-lab.github.io/Sutra/) · [Deployment status](https://github.com/mousmithakur22-lab/Sutra/actions/workflows/pages.yml)

SUTRA is an educational Indian Sign Language prototype for non-commercial learning and research. See the dataset and media credits below before reusing any assets.

## Website updates

Push changes to `main` to run the tests and deploy the web build to GitHub Pages. The web link stays the same. Android installs require a separate APK update. The public repository excludes APKs, signing keys and generated builds.

## Windows par kholein

GitHub se project download karne par pehle Node.js install karke project folder mein `npm ci` aur `npm run build` chalayein. Phir **Start SUTRA.cmd** par double-click karein. Chrome mein [Sign dictionary](http://127.0.0.1:5179/#learn/dictionary) kholein. Terminal ko khula rakhein. Server band karne ke liye Ctrl+C dabayein.

## Android

Naya **SUTRA-test.apk** Android phone par transfer karke install karein. Android 8+ aur updated Android System WebView chahiye. Ye local testing ka debug build hai. Android speech service aur voice pack ki zaroorat ho sakti hai. Android package verify hua hai. Physical phone testing abhi baaki hai.

## Video call with captions

1. Dono devices par SUTRA kholein. Home se **Video call with captions** chunein. Camera permission dein. Awaaz bhi bhejni ho toh call shuru karne se pehle **Include microphone** chunein.
2. Pehle device par **Create invite → Copy code** dabayein. Poora code private message mein doosre person ko bhejein. SUTRA ka call page khula rehne dein.
3. Doosre device par **Join call** chunein, invite paste karein aur **Create reply → Copy code** dabayein. Reply code pehle person ko bhejein. Pehle device par reply paste karke **Connect** dabayein. Codes teen minute mein expire hote hain.
4. **ISL words** mode mein ek sign karein aur phir haath neeche karein. Pehla possible match doosre person ko automatically dikhega. Galat ho toh **Correct this sign** se doosra word chunein ya **Send caption** se sahi text bhejein. **Quick poses** mein thumbs-up jaise shortcuts hain. **Off** se apne automatic captions rok sakte hain.
5. **End call** se call band karein. App khud call ya captions save nahi karti. Saamne wale ke paas video aur captions jaate hain, isliye sirf trusted person se connect karein.

Calls use direct WebRTC. Only exchange invite and reply codes privately. They include connection information such as network addresses. The **Try across networks** option uses Google STUN for discovery. Disable it on both devices to try a local Wi-Fi call without STUN. No relay is configured, so some mobile networks, firewalls and Wi-Fi networks may prevent calls. Keep both apps in the foreground during the call. Automatic captions are guesses for isolated signs and do not translate continuous ISL sentences. Private labels saved in My signs are excluded from automatic call captions. Other apps such as WhatsApp do not feed video into SUTRA.

## Signs dekhna

- Home par **Hello!** ya **Thank you** dabayein. Voice ke saath video khulega. **I need water** mein neeche arrows se teenon words dekhein.
- **Learn ISL → Dictionary** mein 11,578 entries hain. Inmein alternative labels, groups aur phrases bhi hain. **Offline videos** mein saare 104 local demonstrations hain. **Letters & numbers** mein A–Z aur digits dekhein.
- **Translate → Text to Sign** mein English type karein, ya **Voice to Sign** mein bol kar dekhein. Hindi aur Hinglish ke kuch words bhi mapped hain. **Show signs** se matched words aayenge. Unknown English words ke liye ISL letters milenge.
- **Video** local recording hai. **Motion** hand tracking ka approximate playback hai. **Online** ko internet chahiye. Agar video blank ho toh **Spell** se letters dekhein ya original YouTube link kholein. Long messages mein har word alag select karein.

## Camera se text

1. **Translate → Sign to Text → ISL words** kholein. **535 word references** mein supported word dekh kar uska movement practice karein.
2. **Start camera** dabayein aur permission dein. Achhi light mein upper body aur haath visible rakhein. **Capture one sign** dabakar 3.5 seconds mein ek sign karein. List mein se sahi word select karein. Galat results ko chhod dein. **Speak** dabane se pehle message check karein.
3. Apna sign jodne ke liye capture ke baad **Save this movement as my sign** kholein. Naam type karke **Save sign** dabayein. Ab agle capture mein uska match bhi check hoga. **My signs** mein sample dekhein ya remove karein. Personal labels ko dictionary ke official signs se alag rakhein. Same label par typed lookup mein aapka sample pehle aata hai.
4. **Letters** 23 static ISL letters ke liye hai. H, J, Y ke sirf diagrams diye gaye hain. Ek pose hold karein, repeat ke pehle haath hata lein. **Quick poses** mein 7 purane shortcuts bhi available hain.
5. **Video to Text** mein **Choose video** se ek chhota MP4 ya WebM select karein. ISL words mode mein ek clip mein ek hi sign karein. Suggestions mein se sahi word chunein. **Replay** se clip dobara dekh sakte hain, aur **Choose video** se doosri clip khol sakte hain. Nayi clip se purane suggestions hat jaate hain. Message mein pehle se jode gaye words hatane ke liye **Clear** dabayein. Agar device video na khol paaye toh app 96 MB tak ki file ke pehle 20 seconds ko isi device par convert karne ki koshish karegi. H.264 MP4 ya WebM sabse pehle try karein. **Live conversation** ek device par turn-by-turn use karein.

## Limitations and privacy

This is an educational research prototype. The 535-word matcher compares two-hand landmark sequences to 708 examples with dynamic time warping. Outside calls it suggests up to five similar words for the user to choose. Calls share the first guess automatically and let the signer correct it. On 34 held-out ISL500 clips from another signer, the correct answer was first for 7 and in the top five for 13. These are limited test results. Reliability across people and cameras remains low. New personal samples may help. Face, posture and ISL sentence grammar are outside this matcher. Do not rely on it for important decisions.

The static letter classifier uses scale-normalized nearest prototypes with rejection. The training script's held-out check found 945 correct predictions among 1,057 accepted frames from 1,150 samples, with weak performance on several letters including A, Q and Z. Still-frame results do not measure live camera accuracy. The seven quick poses are app shortcuts.

Recognition runs locally. During a call the other participant receives video, optional audio and captions. Only explicitly saved personal hand coordinates and labels persist, along with profile, settings, progress, up to 300 messages and saved texts. Anyone using the same profile may see them. Remove individual entries or clear site/app storage to reset. Browser speech and Android dictation may use online providers. Online videos are served by YouTube. There is no cloud sync.

## SUTRA mein DSA kaise use hota hai

Maan lo reference video mein “Hello” dheere kiya gaya hai aur camera ke saamne aapne usi sign ko jaldi kiya. `src/match.js` mein ye steps chalte hain.

1. **Arrays** mein har hand ke 21 points aate hain. `sequence` movement ko 12 frames mein sample karta hai. App original aur mirror image dono compare karti hai.
2. **Dynamic programming** se `align` Dynamic Time Warping (DTW) karta hai. Har frame pair ke liye movement ka difference aur pichhle teen possible steps mein se sabse chhota total jodta hai. Isse ek hi movement alag speed par bhi compare ho sakta hai. Chhota total zyada similar match dikhata hai. Code ek row aur pichhli diagonal value yaad rakhta hai.
3. **Map** mein `match` ek word ki sabhi recordings mein se sabse kam score rakhta hai. “Thank you” aur “Thankyou” ka ek hi result aata hai.
4. **Max-heap** mein `closestWords` best 5 words rakhta hai. Root par in paanch mein sabse zyada score hota hai. Agar agla score usse kam hai toh woh root ko replace karta hai. End mein sirf ye 5 results sort hote hain. Equal scores par pehle mila word pehle rehta hai.

For n distinct candidates and k suggestions, heap selection takes O(n log k) time and O(k) extra space for k ≥ 2. Sorting the selected results takes O(k log k). The separate score map uses O(n) space. This speeds up selection for large candidate lists. It does not change the recognition model. `npm test` checks that the heap and a full stable sort pick the same words.

## Development

Use Node.js 22.12+ and npm. Run `npm ci`, `npm run dev`, `npm run build`, then `npm start`. The included dist is ready to launch. The server listens on loopback. For Android use JDK 17, Android SDK platform 35+ and build tools 36. Set ANDROID_HOME, then `npm run android` after building the web files. The script uses a local debug key, excluded from the project ZIP. Use a proper release setup before any public distribution.

- `npm test` covers sign lookup and pose filtering. `node tests/signs.js` checks local playback of all 104 videos, dictionary, camera and uploads with external content blocked. `npm run check` covers browser flows and mobile widths. Run `node tests/uploads.js` for file switching, replay, non-black previews and invalid files. This test uses an HEVC Help.mp4 from the temporary sutra-isl folder when available and falls back to the packaged WebM otherwise. Chrome required. Camera tests use media fixtures, never your webcam.
- `scripts/clips.py` uses OpenCV to transcode dictionary videos to 640×360 silent WebM. `python scripts/motions.py video full` uses MediaPipe to extract two sampling rates, then `python scripts/motions.py pack` reads ISL500 data via h5py. `scripts/letters.py` uses NumPy. These developer tools expect separate datasets in the temporary directory, as indicated in the scripts. The distributed app already contains the outputs. The optional `node tests/recognition.js` comparison uses the held-out export from the packing step.

Run `node tests/calls.js` for a local two-browser call with synthetic audio and sample videos. The test disables STUN and never opens real cameras or microphones.

## Sources and acknowledgements

- Indian Sign Language Research and Training Centre, Department of Empowerment of Persons with Disabilities, Ministry of Social Justice and Empowerment, Government of India. Selected [ISLRTC dictionary](https://islrtc.nic.in/faq/) videos accessed via the [Data.gov.in re-encoded educational archive](https://huggingface.co/datasets/silentone0725/Indian_Sign_Language_Data.gov_Rencoded). Used for non-commercial learning. Do not resell.
- [AI4Bharat index](https://github.com/AI4Bharat/sign-language.ai4bharat.org/blob/master/docs/dictionary.md) with ISLRTC, RKMVERI and WinVinaya sources. [PM e-Vidya ISL 31](https://www.youtube.com/watch?v=2fzW6VIHsqw) for the A–Z lesson. [SignBridge references](https://github.com/Prateek-Singh07/SignBridge/blob/main/ASSET_LICENSES.md) for ISLRTC alphabet and digit charts.
- [ISL500](https://huggingface.co/datasets/ISL500/ISL-DATA) hand tracking data for research and academic use only. [Dwibon Bhargab Deka's ISL hand landmark data](https://www.kaggle.com/datasets/dwibonbhargabdeka/isl-dataset-mediapipe-hand-landmarks) for static fingerspelling.
- [Google MediaPipe Gesture Recognizer](https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task), MediaPipe Tasks Vision, React, Lucide, DM Sans and Nunito. See licenses and package-lock.json.
- [FFmpeg WebAssembly](https://github.com/ffmpegwasm/ffmpeg.wasm) via @ffmpeg/core 0.12.10 for local video conversion. GPL-2.0-or-later, see licenses/GPL-2.0.txt.
