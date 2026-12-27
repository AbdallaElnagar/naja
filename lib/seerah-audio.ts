/** السيرة النبوية لأحمد عامر — حلقات البودكاست الرسمي (Anchor/Spotify)، تُبث وتُنزَّل من مصدرها ولا تُستضاف هنا. */
export type SeerahEpisode = { title: string; url: string; duration: string; bytes: number };
export const SEERAH_AUDIO_SOURCE = 'https://anchor.fm/s/b9963fd4/podcast/rss';
export const SEERAH_YOUTUBE_PLAYLIST = 'https://www.youtube.com/playlist?list=PLSSxr3Rf2_X2oKwiy4UhzIdj4ACzB6dee';
export const SEERAH_EPISODES: SeerahEpisode[] = [
  { title: "السيرة النبوية الدرس الاول العالم قبل الاسلام", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/50f0db2e-cfd5-b748-39b1-23a2f7eb522b.m4a", duration: "00:46:22", bytes: 44993959 },
  { title: "السيرة النبوية الدرس التاني مولد النبي وشبابه", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/2ecb284a-612f-93bf-62f3-e90e607c268a.mp3", duration: "00:46:03", bytes: 44216519 },
  { title: "السيرة النبوية الدرس التالت الجزء الاول وصف النبي صلى الله عليه وسلم وزواجه من السيدة خديجة", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/c0b98c1b-2347-2aa2-603e-c2b3a4277f35.mp3", duration: "00:27:44", bytes: 26629795 },
  { title: "السيرة النبوية الدرس التالت الجزء التاني وصف النبي صلى الله عليه وسلم وزواجه من السيدة خديجة", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/8af29a90-5c65-628f-8488-c67a800d76db.mp3", duration: "00:24:33", bytes: 23578917 },
  { title: "السيرة النبوية الدرس الرابع نزول الوحي على النبي والدعوة السرية في مكة", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/d4ac5358-e962-ddf4-f059-f91fe98a1679.mp3", duration: "01:05:31", bytes: 62910069 },
  { title: "السيرة النبوية الدرس الخامس بداية الجهر بالدعوة", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/0b772a99-3e4e-4d38-a83f-8a6fdb42c5ec.mp3", duration: "00:53:10", bytes: 51047115 },
  { title: "السيرة النبوية الدرس السادس بداية فترة استضعاف المسلمين في مكة والهجرة الى الحبشة", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/9f8ffd4c-152c-7643-ef02-2230a206d7fe.mp3", duration: "01:03:25", bytes: 60894863 },
  { title: "السيرة النبوية الدرس السابع اسلام عمر بن الخطاب ووفاة ابو طالب عم النبي", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/8e83f1db-cd78-2f48-ef6d-da0134f10039.mp3", duration: "00:51:49", bytes: 50317009 },
  { title: "السيرة النبوية الدرس التامن عام الحزن ورحيل النبي صلى الله عليه وسلم الى الطائف", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/242175ea-0e83-c61a-4237-6aed483c21c6.mp3", duration: "00:53:30", bytes: 51953258 },
  { title: "السيرة النبوية الدرس التاسع رحلة الاسراء والمعراج", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/6de8863d-9dd7-5daf-716a-0ee00978ce0e.mp3", duration: "00:54:21", bytes: 52791543 },
  { title: "السيرة النبوية الدرس العاشر الطواف على القبائل وبيعة العقبة الاولى", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/a5e5b6e3-9bd7-83d9-6d55-c6ccdf50c434.mp3", duration: "01:05:09", bytes: 63268185 },
  { title: "السيرة النبوية الدرس الحادي عشر احداث الهجرة الى المدينة", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/1398b339-42a1-0288-650d-809a77492f5b.mp3", duration: "01:06:31", bytes: 64595447 },
  { title: "السيرة النبوية الدرس الثاني عشر بداية العهد المدني وتاسيس مدينة المسلمين", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/88c358e1-6cec-6d23-2533-51ef619ec0b5.mp3", duration: "00:50:43", bytes: 49262800 },
  { title: "السيرة النبوية الدرس الثالث عشر مجتمع المدينة ومفهوم الجهاد في سبيل الله", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/e76e2a10-d221-64e6-6ed3-c38e493ef6e8.mp3", duration: "01:07:04", bytes: 65131081 },
  { title: "السيرة النبوية الدرس الرابع عشر غزوة بدر", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/16539a79-45e7-9975-1eae-c0f458b2925c.mp3", duration: "01:05:33", bytes: 63667299 },
  { title: "السيرة النبوية الدرس الخامس عشر اجداث ما بين بدر واحد", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/31d0bbee-c4ca-6972-2f69-f7e0d0b1b31b.mp3", duration: "00:48:54", bytes: 47495197 },
  { title: "السيرة النبوية الدرس السادس عشر غزوة احد", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/c0c3e3ab-5d0f-b06a-f6f7-577b99f8c0c4.mp3", duration: "01:12:14", bytes: 70148884 },
  { title: "السيرة النبوية الدرس السابع عشر حادثة الافك", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/0e8ebdcf-d7c6-5259-e7cb-8db62429256b.mp3", duration: "01:04:14", bytes: 62382223 },
  { title: "السيرة النبوية الدرس الثامن عشر غزوة الخندق", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/1fea40ad-9159-ea2d-5b69-3133165e9ab7.mp3", duration: "01:02:33", bytes: 60753366 },
  { title: "السيرة النبوية الدرس التاسع عشر صلح الحديبية", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/49b84776-a1b8-24f1-340a-a096c5e92b39.mp3", duration: "01:00:41", bytes: 58929294 },
  { title: "السيرة النبوية الدرس العشرون غزوة خيبر", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/e0b9638c-ecac-736a-b1f7-430cb12e4ad9.mp3", duration: "00:54:55", bytes: 53332030 },
  { title: "الدرس الواحد والعشرون احداث ما قبل فتح مكة", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/3d08e298-b548-d198-6893-8000bdf400d7.mp3", duration: "01:10:46", bytes: 68726601 },
  { title: "السيرة النبوية الدرس الثاني والعشرون فتح مكة", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/142416bf-5841-9de5-fbc6-8a924f02a567.mp3", duration: "01:07:35", bytes: 64884933 },
  { title: "السيرة النبوية الدرس الثالث والعشرون غزوة حنين وحصار الطائف", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/55f38382-81fc-a4de-7efc-e254d6de5022.mp3", duration: "01:11:17", bytes: 69224425 },
  { title: "الدرس الرابع والعشرون غزوة تبوك", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/bb4ba642-a4ad-c6f5-1268-5ee1e001f76f.mp3", duration: "01:03:06", bytes: 61278727 },
  { title: "السيرة النبوية الدرس الخامس والعشرون والاخير وفاة النبي صلى الله عليه وسلم", url: "https://d3ctxlq1ktw2nl.cloudfront.net/staging/2023-6-21/dcc42d49-7f48-5f55-e162-3f437087208b.mp3", duration: "01:00:42", bytes: 58942451 },
];
