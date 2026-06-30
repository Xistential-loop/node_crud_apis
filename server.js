// server.js

import http from 'http';
import { readFileAsync, writeFileAsync, getUserWithId, getUsersArray, getResponseObject, sendResponse } from './helpers.js';
import { error } from 'console';
import { configDotenv } from 'dotenv';

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {

   const baseUrl = `http://${req.headers.host}/`
   const urlObj = new URL(req.url, baseUrl)
   let pathName = urlObj.pathname

   //remove forward slash(es) from the end of the url
   pathName = pathName.replace(/\/+$/, '') || '/'

   // split path to separate user ID
   const pathSegments = pathName.split('/')
   console.log("Path segments: ", pathSegments)

   const resourceName = pathSegments[1] ? `/${pathSegments[1]}` : '/'
   const id = pathSegments[2]
   let response = null;

   switch (resourceName) {
      case '/':
         sendResponse(res, 200, true, "Welcome to CRUD APIs home!")
         return;
         break;

      case '/users':
         if (id) {
            const intId = Number(id)
            if (Number.isNaN(intId)) {
               sendResponse(res, 400, false, "Invalid user ID!")
            } else {
               let users = []
               if (req.method == 'GET') {
                  getUsersArray()
                     .then((users) => {
                        let userWithId = getUserWithId(users, intId)
                        if (userWithId) {
                           sendResponse(res, 200, true, `Found user with id ${intId}`, userWithId)
                        } else {
                           sendResponse(res, 404, false, `Can't find user with id ${intId}`)
                        }
                     }).catch((error) => {
                        console.error("Error in GET /users/id: ", error.message)
                        sendResponse(res, 500, false, "Internal server error!")
                     })
               }
               else if (req.method == "PUT") {
                  let body = ''
                  req.on('data', (chunk) => {
                     body += chunk.toString()
                  })

                  req.on('end', () => {
                     let modifiedDetails = JSON.parse(body)

                     getUsersArray()
                        .then(users => {
                           let userWithId = getUserWithId(users, intId)
                           if (userWithId) {
                              const modifiedUser = { ...userWithId, ...modifiedDetails }

                              const modifiedUserID = users.findIndex((user) => user.id == modifiedUser.id)

                              users[modifiedUserID] = modifiedUser

                              writeFileAsync(users)
                                 .then(() => {
                                    sendResponse(res, 200, true, "User details updated successfully!", modifiedUser)
                                 }).catch((error) => {
                                    console.error(error.message)
                                    sendResponse(res, 500, false, "Internal server error!")
                                 })
                           } else {
                              sendResponse(res, 404, false, `Can't find user with ID ${intId}`)
                           }

                        }).catch((error) => {
                           console.error(error.message)
                           sendResponse(res, 500, false, "Internal server error!")
                        })
                  })
               } else if (req.method == "DELETE") {
                  getUsersArray()
                     .then((users) => {
                        let userToDelete = getUserWithId(users, intId)
                        if (userToDelete) {
                           let filteredUsers = users.filter((user) => {
                              return user.id != intId
                           })
                           writeFileAsync(filteredUsers)
                              .then(() => {
                                 sendResponse(res, 200, true, `Successfully deleted user with id: ${intId}!`)
                              }).catch((error) => {
                                 console.error("Error in DELETE /users/id: ", error.message)
                                 sendResponse(res, 500, false, "Internal server error!")
                              })
                        }
                        else {
                           sendResponse(res, 404, false, `Couldn't find user with ID ${intId}`)
                        }
                     }).catch((error) => {
                        console.error("Error in DELETE /users/id: ", error.message)
                        sendResponse(res, 500, false, "Internal server error!")
                     })
               } else {
                  sendResponse(res, 405, false, `Method not allowed!`)
               }
            }
         } else {
            if (req.method == 'GET') {
               getUsersArray()
                  .then((users) => {
                     if (users) {
                        sendResponse(res, 200, true, `Fetched users successfully!`, users)
                     } else {
                        sendResponse(res, 500, false, "Something went wrong! Can't fetch users at the moment!")
                     }
                  }).catch((error) => {
                     console.error("Error in GET /users: ", error.message)
                     sendResponse(res, 500, false, "Internal server error!")
                  })
            } else if (req.method == "POST") {
               let body = '';

               req.on('data', (chunk) => {
                  body += chunk.toString()
               })

               req.on('end', () => {
                  try {
                     let data = JSON.parse(body)
                  } catch (error) {
                     console.error("Can't parse request body")
                     sendResponse(res, 500, false, "Can't parse JSON payload!")
                     return
                  }

                  const newUser = { id: Date.now(), ...data }

                  getUsersArray()
                     .then((users) => {
                        users.push(newUser)
                        writeFileAsync(users)
                           .then(() => {
                              sendResponse(res, 201, true, "Successfully created new user!", newUser)
                           }).catch((error) => {
                              console.error("Error in POST /users: ", error.message)
                              sendResponse(res, 500, false, "Internal server error!")
                           })
                     }).catch((error) => {
                        console.error("Error in POST /users: ", error.message)
                        sendResponse(res, 500, false, "Internal server error!")
                     })
               })

            } else {
               sendResponse(res, 405, false, "Method not allowed!")
            }
         }
         break;

      default:
         sendResponse(res, 404, false, "Route not found!")
         break;
   }
})

server.listen(PORT, `localhost`, () => {
   console.log(`Server listening on port ${PORT}`)
})