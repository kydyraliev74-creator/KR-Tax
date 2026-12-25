import { useEffect, useMemo, useState } from 'react'
import { collection, doc, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { db } from '../firebase.jsx'
import { getErrorMessage } from '../utils.js'
import { getToday } from '../shared/date.js'
import { summarizeReviews } from '../shared/ratings.js'
import { buildDemoAds } from '../shared/data/demo/demoAds.js'
import { buildDemoNews } from '../shared/data/demo/demoNews.js'
import { buildDemoRequests } from '../shared/data/demo/demoRequests.js'
import { buildDemoReviews } from '../shared/data/demo/demoReviews.js'
import { isDemoEnabled } from '../shared/data/demo/demoMode.js'

const DEMO = isDemoEnabled()

const toItems = (snapshot) => snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))

// Общие данные сайта, доступные всем (даже без входа): объявления водителей, объявления
// пассажиров «Ищу машину», отзывы (для рейтинга водителей), реквизиты поддержки, новости.
// Обновляются в реальном времени через подписки Firestore.
export function usePublicData() {
  const [ads, setAds] = useState([])
  const [rideRequests, setRideRequests] = useState([])
  const [reviews, setReviews] = useState([])
  const [supportDetails, setSupportDetails] = useState('')
  const [newsItems, setNewsItems] = useState([])
  const [newsError, setNewsError] = useState('')
  const [dataError, setDataError] = useState('')
  const [dataLoading, setDataLoading] = useState(true)

  useEffect(() => {
    const onError = (error) => setDataError(getErrorMessage(error))
    const unsubscribers = [
      onSnapshot(
        query(collection(db, 'ads'), orderBy('date', 'asc')),
        (snapshot) => {
          setAds(toItems(snapshot))
          setDataLoading(false)
          setDataError('')
        },
        (error) => {
          onError(error)
          setDataLoading(false)
        },
      ),
      // Прошедшие объявления пассажиров не загружаем — они никому не нужны.
      onSnapshot(
        query(collection(db, 'rideRequests'), where('date', '>=', getToday()), orderBy('date', 'asc')),
        (snapshot) => setRideRequests(toItems(snapshot)),
        // Пока новые правила Firestore не опубликованы, раздел просто будет пустым.
        (error) => console.warn('rideRequests:', error.code || error),
      ),
      onSnapshot(
        collection(db, 'reviews'),
        (snapshot) => setReviews(toItems(snapshot)),
        (error) => console.warn('reviews:', error.code || error),
      ),
      onSnapshot(doc(db, 'settings', 'public'), (snapshot) => {
        setSupportDetails(snapshot.exists() ? snapshot.data().supportDetails || '' : '')
      }, onError),
      onSnapshot(collection(db, 'news'), (snapshot) => {
        setNewsItems(toItems(snapshot))
        setNewsError('')
      }, (error) => setNewsError(getErrorMessage(error))),
    ]
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe())
  }, [])

  // Демо-режим: к настоящим данным добавляются вымышленные (см. shared/data/demo).
  const today = getToday()
  const allAds = useMemo(() => (DEMO ? [...ads, ...buildDemoAds(today)] : ads), [ads, today])
  const allNews = useMemo(() => (DEMO ? [...newsItems, ...buildDemoNews()] : newsItems), [newsItems])
  const allRequests = useMemo(
    () => (DEMO ? [...rideRequests, ...buildDemoRequests(today)] : rideRequests)
      .sort((a, b) => `${a.date} ${a.time || ''}`.localeCompare(`${b.date} ${b.time || ''}`)),
    [rideRequests, today],
  )
  const ratings = useMemo(
    () => summarizeReviews(DEMO ? [...reviews, ...buildDemoReviews(today)] : reviews),
    [reviews, today],
  )

  // realAds / realNews / realRequests — только настоящие данные из Firestore (для админ-панели).
  return {
    ads: allAds,
    rideRequests: allRequests,
    ratings,
    newsItems: allNews,
    realAds: ads,
    realNews: newsItems,
    realRequests: rideRequests,
    demo: DEMO,
    supportDetails,
    newsError,
    dataError,
    setDataError,
    dataLoading,
  }
}
