pipeline {
  agent none
  options { timestamps() }

  stages {
    stage('Server') {
      agent { docker { image 'node:22' } }
      environment {
        HOME = "${WORKSPACE}"
        DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/ci'
      }
      steps {
        dir('server') {
          sh 'npm ci'
          sh 'npm run ts'
          sh 'npm test'
          sh 'npm run build'
        }
      }
    }

    stage('Client') {
      agent { docker { image 'node:22' } }
      environment {
        HOME = "${WORKSPACE}"
        NEXT_PUBLIC_FIREBASE_API_KEY = 'ci-placeholder'
        NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = 'ci-placeholder.firebaseapp.com'
        NEXT_PUBLIC_FIREBASE_PROJECT_ID = 'ci-placeholder'
        NEXT_PUBLIC_GRAPHQL_URL = 'http://localhost:4000/graphql'
      }
      steps {
        dir('client') {
          sh 'npm ci'
          sh 'npm run lint'
          sh 'npm run ts'
          sh 'npm test'
          sh 'npm run build'
        }
      }
    }
  }
}


