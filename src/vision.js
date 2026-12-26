import {asset} from './asset.js'
import { FilesetResolver, GestureRecognizer } from '@mediapipe/tasks-vision'

export async function createReader(){
  const engine=await FilesetResolver.forVisionTasks(new URL(asset('wasm'),document.baseURI).href)
  return GestureRecognizer.createFromOptions(engine,{
    baseOptions:{modelAssetPath:asset('models/gesture_recognizer.task'),delegate:'CPU'},
    runningMode:'VIDEO',numHands:2
  })
}
