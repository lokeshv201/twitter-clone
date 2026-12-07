const express = require('express')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const path = require('path')
const bcrypt = require('bcrypt')
const databasePath = path.join(__dirname, `twitterClone.db`)
const jwt = require('jsonwebtoken')

const app = express()

app.use(express.json())

let db = null

const initializeDbAndServer = async () => {
  try {
    db = await open({
      filename: databasePath,
      driver: sqlite3.Database,
    })

    app.listen(3000, () =>
      console.log('Server Running at http://localhost:3000/'),
    )
  } catch (error) {
    console.log(`DB Error: ${error.message}`)
    process.exit(1)
  }
}
initializeDbAndServer()
//To check valid len of password
const isPasswordMatched = password => {
  if (password.length > 5) {
    return true
  } else {
    return false
  }
}

//To create user
app.post(`/register/`, async (request, response) => {
  let {username, password, name, gender} = request.body
  const getUserQuery = `select * from user where username = '${username}'`
  const dbUser = await db.get(getUserQuery)

  if (dbUser == undefined) {
    if (isPasswordMatched(password)) {
      const hashedPassword = await bcrypt.hash(password, 10)
      const createUserQuery = `insert into user(username, password, name, gender) values('${username}', '${hashedPassword}', '${name}', '${gender}');`
      await db.run(createUserQuery)
      response.status(200)
      response.send(`User created successfully`)
    } else {
      response.status(400)
      response.send('Password is too short')
    }
  } else {
    response.status(400)
    response.send('User already exists')
  }
})

//To login
app.post(`/login/`, async (request, response) => {
  let {username, password} = request.body
  const getUserQuery = `select * from user where username='${username}';`
  const dbUser = await db.get(getUserQuery)
  if (dbUser !== undefined) {
    const isPasswordMatched = await bcrypt.compare(password, dbUser.password)
    if (isPasswordMatched === true) {
      const payload = {username: username}
      const jwtToken = jwt.sign(payload, 'token')
      response.send({jwtToken})
    } else {
      response.status(400)
      response.send('Invalid password')
    }
  } else {
    response.status(400)
    response.send('Invalid user')
  }
})

//authentication
const authenticateToken = (request, response, next) => {
  let jwtToken
  const authHeader = request.headers['authorization']
  if (authHeader !== undefined) {
    jwtToken = authHeader.split(' ')[1]
  }
  if (jwtToken === undefined) {
    response.status(401)
    response.send('Invalid JWT Token')
  } else {
    jwt.verify(jwtToken, 'token', async (error, payload) => {
      if (error) {
        response.status(401)
        response.send('Invalid JWT Token')
      } else {
        request.username = payload.username
        next()
      }
    })
  }
}

//Returns the latest tweets of people whom the user follows. Return 4 tweets at a time
app.get(`/user/tweets/feed/`, authenticateToken, async (request, response) => {
  let {username} = request
  const userQuery = `SELECT user_id FROM user WHERE username = '${username}'`
  const user = await db.get(userQuery)
  const userId = user.user_id
  const getLatestTweetsQuery = `select distinct user.username, tweet.tweet, datetime(tweet.date_time) as dateTime from follower
  inner join tweet on follower.following_user_id = tweet.user_id inner join user on tweet.user_id = user.user_id
  where follower.follower_user_id=${userId} order by tweet.date_time desc limit 4;`
  const latestTweets = await db.all(getLatestTweetsQuery)
  response.send(latestTweets)
})

//Returns the list of all names of people whom the user follows
app.get(`/user/following/`, authenticateToken, async (request, response) => {
  let {username} = request
  const userQuery = `SELECT user_id FROM user WHERE username = '${username}'`
  const user = await db.get(userQuery)
  const userId = user.user_id
  const getNamesQuery = `select  user.name from user inner join follower on user.user_id = follower.following_user_id where
  follower.follower_user_id = ${userId}`
  const userNames = await db.all(getNamesQuery)
  response.send(userNames)
})

//Returns the list of all names of people who follows the user
app.get(`/user/followers/`, authenticateToken, async (request, response) => {
  let {username} = request
  const userQuery = `SELECT user_id FROM user WHERE username = '${username}'`
  const user = await db.get(userQuery)
  const userId = user.user_id
  const getNamesQuery = `select user.name from user inner join follower on user.user_id = follower.follower_user_id
  where follower.following_user_id = ${userId}`
  const userNames = await db.all(getNamesQuery)
  response.send(userNames)
})

// Discription_1:If the user requests a tweet other than the users he is following
// 2 If the user requests a tweet of the user he is following, return the tweet, likes count, replies count and date-time

app.get(`/tweets/:tweetId/`, authenticateToken, async (request, response) => {
  let {username} = request
  const userQuery = `SELECT user_id FROM user WHERE username = '${username}'`
  const user = await db.get(userQuery)
  const userId = user.user_id
  let {tweetId} = request.params

  const checkQuery = `
    SELECT tweet.tweet_id
    FROM tweet
    INNER JOIN follower
      ON tweet.user_id = follower.following_user_id
    WHERE follower.follower_user_id = ${userId}
      AND tweet.tweet_id = ${tweetId};`
  const validTweet = await db.get(checkQuery)

  if (validTweet === undefined) {
    response.status(401)
    response.send('Invalid Request')
    return
  } else {
    const getTweetQuery = `select tweet, datetime(tweet.date_time) as dateTime from tweet where tweet_id = ${tweetId}`
    const getTweet = await db.get(getTweetQuery)
    const getLikesQuery = `select count(*) as likes from like where tweet_id=${tweetId}`
    const getLikes = await db.get(getLikesQuery)
    const getRepliesQuery = `select count(*) as replies from reply where tweet_id=${tweetId}`
    const getReplies = await db.get(getRepliesQuery)
    response.send({
      tweet: getTweet.tweet,
      likes: getLikes.likes,
      replies: getReplies.replies,
      dateTime: getTweet.dateTime,
    })
  }
})

// Discription_1:If the user requests a tweet other than the users he is following
// 2 If the user requests a tweet of a user he is following, return the list of usernames who liked the tweet
app.get(
  `/tweets/:tweetId/likes`,
  authenticateToken,
  async (request, response) => {
    let {username} = request
    const userQuery = `SELECT user_id FROM user WHERE username = '${username}'`
    const user = await db.get(userQuery)
    const userId = user.user_id
    let {tweetId} = request.params

    const checkQuery = `
    SELECT tweet.tweet_id
    FROM tweet
    INNER JOIN follower
      ON tweet.user_id = follower.following_user_id
    WHERE follower.follower_user_id = ${userId}
      AND tweet.tweet_id = ${tweetId};`
    const validTweet = await db.get(checkQuery)
    console.log(validTweet)
    if (validTweet === undefined) {
      response.status(401)
      response.send('Invalid Request')
      return
    } else {
      const getUsernameQuery = `select user.username from user inner join like on user.user_id = like.user_id where like.tweet_id = ${tweetId}`
      const userNames = await db.all(getUsernameQuery)
      let usernameArray = []
      for (let each of userNames) {
        usernameArray.push(each.username)
      }
      console.log(usernameArray)
      response.send({
        likes: usernameArray,
      })

      //response.send({
      //likes: userNames.map(eachUser => eachUser.username),
      // })
    }
  },
)

//If the user requests a tweet other than the users he is following
//If the user requests a tweet of a user he is following, return the list of replies.
app.get(
  `/tweets/:tweetId/replies`,
  authenticateToken,
  async (request, response) => {
    let {username} = request
    const userQuery = `SELECT user_id FROM user WHERE username = '${username}'`
    const user = await db.get(userQuery)
    const userId = user.user_id
    let {tweetId} = request.params

    const checkQuery = `
    SELECT tweet.tweet_id
    FROM tweet
    INNER JOIN follower
      ON tweet.user_id = follower.following_user_id
    WHERE follower.follower_user_id = ${userId}
      AND tweet.tweet_id = ${tweetId};`
    const validTweet = await db.get(checkQuery)
    console.log(validTweet)
    if (validTweet === undefined) {
      response.status(401)
      response.send('Invalid Request')
      return
    } else {
      const getNameReplyQuery = `select user.name, reply.reply from user inner join reply on user.user_id = reply.user_id where reply.tweet_id = ${tweetId}`
      const nameAndReply = await db.all(getNameReplyQuery)

      response.send({
        replies: nameAndReply.map(eachUser => eachUser),
      })
    }
  },
)

//Returns a list of all tweets of the user
app.get(`/user/tweets/`, authenticateToken, async (request, response) => {
  const {username} = request

  const userQuery = `
    SELECT user_id
    FROM user
    WHERE username = '${username}';
  `

  const user = await db.get(userQuery)
  const userId = user.user_id

  const getTweetsQuery = `
    SELECT
      tweet.tweet,
      COUNT(DISTINCT like.like_id) AS likes,
      COUNT(DISTINCT reply.reply_id) AS replies,
      datetime(tweet.date_time) AS dateTime
    FROM tweet
    LEFT JOIN like
      ON tweet.tweet_id = like.tweet_id
    LEFT JOIN reply
      ON tweet.tweet_id = reply.tweet_id
    WHERE tweet.user_id = ${userId}
    GROUP BY tweet.tweet_id
    ORDER BY tweet.date_time DESC;
  `

  const tweets = await db.all(getTweetsQuery)

  response.send(tweets)
})

//Create a tweet in the tweet table
app.post(`/user/tweets/`, authenticateToken, async (request, response) => {
  let {username} = request
  const userQuery = `SELECT user_id FROM user WHERE username = '${username}'`
  const user = await db.get(userQuery)
  const userId = user.user_id
  let {tweet} = request.body
  const createTweetQuery = `
    INSERT INTO tweet (tweet, user_id, date_time)
    VALUES ('${tweet}', ${userId}, DATETIME('now'));
  `

  await db.run(createTweetQuery)

  response.send('Created a Tweet')
})

//If the user requests to delete a tweet of other users
//If the user deletes his tweet

app.delete(
  '/tweets/:tweetId/',
  authenticateToken,
  async (request, response) => {
    const {username} = request

    const userQuery = `
    SELECT user_id
    FROM user
    WHERE username = '${username}';
  `

    const user = await db.get(userQuery)
    const userId = user.user_id

    const {tweetId} = request.params

    const checkQuery = `
    SELECT *
    FROM tweet
    WHERE tweet_id = ${tweetId}
    AND user_id = ${userId};
  `

    const tweet = await db.get(checkQuery)

    if (tweet === undefined) {
      response.status(401)
      response.send('Invalid Request')
      return
    }

    const deleteTweetQuery = `
    DELETE FROM tweet
    WHERE tweet_id = ${tweetId};
  `

    await db.run(deleteTweetQuery)

    response.send('Tweet Removed')
  },
)
module.exports = app
