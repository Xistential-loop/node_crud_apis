import { error } from 'console';
import fsPromise from 'fs/promises'

export async function readFileAsync() {
   try{
      return await fsPromise.readFile('users.json', 'utf-8')
   }catch(error){
      if(error.code == 'ENOENT'){
         return '[]';
      }
      throw error;
   }
}

export async function writeFileAsync(users) {
   try {
      await fsPromise.writeFile("users.json", JSON.stringify(users))
   } catch (err) {
      console.log("Error writing to file!")
      throw new Error("Error in writing to the file!");
   }
}

export async function getUsersArray() {
   try{
      let usersData = await readFileAsync()
      return JSON.parse(usersData)
   }catch(error){
      console.error("Failed to write read or parse users data: ", error)
      throw new Error("File read error!")
   }
   
}

export function getUserWithId(users, intId) {
   return users.find(user => user.id == intId)
}

export function getResponseObject(success, message, data = null) {
   const responseObject = {
      success,
      message,
      data
   }
   return responseObject;
}

export function sendResponse(res, statusCode, success, message, data ){
   const responseObject = getResponseObject(success, message, data)

   res.writeHead(statusCode, {
      "Content-Type" : "application/json"
   })

   res.end(JSON.stringify(responseObject))
}