# Twitter Clone Backend

A REST API-based Twitter Clone backend developed using Node.js, Express.js and SQLite.

## Features

- User registration and login
- Password hashing using bcrypt
- JWT-based authentication
- Retrieve latest tweets from followed users
- Retrieve followers and following users
- View tweet details, likes and replies
- Create and delete tweets
- Tweet ownership verification

## Technologies Used

- JavaScript
- Node.js
- Express.js
- SQLite
- JSON Web Token (JWT)
- bcrypt
- Postman

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /register/ | Register a user |
| POST | /login/ | Login a user |
| GET | /user/tweets/feed/ | Retrieve latest tweets |
| GET | /user/following/ | Retrieve following users |
| GET | /user/followers/ | Retrieve followers |
| GET | /tweets/:tweetId/ | Retrieve tweet details |
| GET | /tweets/:tweetId/likes/ | Retrieve tweet likes |
| GET | /tweets/:tweetId/replies/ | Retrieve tweet replies |
| GET | /user/tweets/ | Retrieve own tweets |
| POST | /user/tweets/ | Create a tweet |
| DELETE | /tweets/:tweetId/ | Delete own tweet |

## Database Tables

- user
- tweet
- follower
- like
- reply

## Installation and Setup

1. Clone the repository.
2. Install dependencies using `npm install`.
3. Create the database using `sqlite3 twitterClone.db < schema.sql`.
4. Start the server using `node server.js`.
5. Access the API at `http://localhost:3000`.

## Authentication

Protected API endpoints require a JWT token in the Authorization header.

`Authorization: Bearer <JWT_TOKEN>`

## Testing

The 11 API endpoints have undergone initial manual functional testing using Postman. Following relationships, likes and replies can be populated manually using SQLite.

## Limitations

This is an educational project. SQL parameterization, secure JWT secret management, comprehensive input validation and additional automated testing are future improvements.

## Author

Lokesh Vaddera
