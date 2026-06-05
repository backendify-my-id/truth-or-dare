package config

import (
	"log"

	"backend/models"
)

// SeedQuestions populates the database with default Truth and Dare questions
func SeedQuestions() {
	if DB == nil {
		log.Fatal("Database connection is not initialized")
	}

	// Check if questions already exist to avoid duplicates
	var count int64
	DB.Model(&models.Question{}).Count(&count)
	if count > 0 {
		log.Printf("Database already contains %d questions. Skipping seeding.", count)
		return
	}

	log.Println("Seeding default Truth or Dare questions...")

	questions := []models.Question{
		// TRUTH Questions
		{Type: models.TypeTruth, Content: "Apa rahasia terbesar yang belum pernah kamu ceritakan kepada siapa pun?", Category: "Deep"},
		{Type: models.TypeTruth, Content: "Siapa orang terakhir yang kamu stalk di media sosial?", Category: "Funny"},
		{Type: models.TypeTruth, Content: "Apa hal paling memalukan yang pernah terjadi padamu?", Category: "Funny"},
		{Type: models.TypeTruth, Content: "Apa ketakutan terbesarmu dalam hubungan?", Category: "Deep"},
		{Type: models.TypeTruth, Content: "Kapan terakhir kali kamu menangis dan kenapa?", Category: "Deep"},
		{Type: models.TypeTruth, Content: "Apa hal yang paling membuatmu cemburu?", Category: "Soft"},
		{Type: models.TypeTruth, Content: "Siapa mantan yang masih kamu pikirkan sampai sekarang?", Category: "Hot"},
		{Type: models.TypeTruth, Content: "Apa fantasi terliarmu yang belum pernah kamu ceritakan?", Category: "Hot"},
		{Type: models.TypeTruth, Content: "Apa hal paling romantis yang pernah kamu lakukan untuk seseorang?", Category: "Soft"},
		{Type: models.TypeTruth, Content: "Bagian tubuh pasanganmu yang paling kamu suka?", Category: "Hot"},
		{Type: models.TypeTruth, Content: "Apa hal yang paling membuatmu tertarik pada pasanganmu saat pertama kali bertemu?", Category: "Soft"},
		{Type: models.TypeTruth, Content: "Apa hal yang paling kamu inginkan dari pasanganmu tapi belum pernah kamu minta?", Category: "Hot"},
		{Type: models.TypeTruth, Content: "Apa kebohongan \"putih\" (white lie) yang pernah kamu katakan pada pasanganmu?", Category: "Deep"},
		{Type: models.TypeTruth, Content: "Siapa selebriti yang akan kamu izinkan untuk menjadi selingkuhanmu (hall pass)?", Category: "Funny"},
		{Type: models.TypeTruth, Content: "Apa kebiasaan jorokmu yang tidak diketahui orang lain?", Category: "Funny"},
		{Type: models.TypeTruth, Content: "Jika kamu bisa memutar waktu, momen apa dalam hidupmu yang ingin kamu ubah?", Category: "Deep"},
		{Type: models.TypeTruth, Content: "Apa impresi pertamamu tentang aku yang ternyata salah besar?", Category: "Deep"},
		{Type: models.TypeTruth, Content: "Apa momen kecil bersamaku yang membuatmu sadar kalau kamu sayang padaku?", Category: "Soft"},
		{Type: models.TypeTruth, Content: "Apa tempat paling aneh atau berisiko di mana kamu pernah \"melakukannya\"?", Category: "Hot"},
		{Type: models.TypeTruth, Content: "Jika aku mengizinkanmu melakukan apa saja padaku selama 1 jam, apa yang akan kamu lakukan?", Category: "Hot"},
		{Type: models.TypeTruth, Content: "Lagu apa yang diam-diam mengingatkanmu padaku saat kamu mendengarnya?", Category: "Soft"},
		{Type: models.TypeTruth, Content: "Pakaian apa yang aku kenakan yang menurutmu paling seksi?", Category: "Hot"},
		{Type: models.TypeTruth, Content: "Apa satu hal yang membuatmu \"ilfeel\" seketika pada seseorang?", Category: "Soft"},
		{Type: models.TypeTruth, Content: "Pernahkah kamu memimpikan orang lain (secara seksual) saat masih berpacaran denganku?", Category: "Hot"},
		{Type: models.TypeTruth, Content: "Apakah kamu pernah naksir salah satu teman dekatku?", Category: "Deep"},
		{Type: models.TypeTruth, Content: "Apa satu sifat dari orang tuaku yang diam-diam tidak kamu sukai?", Category: "Deep"},
		{Type: models.TypeTruth, Content: "Coba tunjukkan riwayat pencarian (search history) terakhir di Google-mu sekarang.", Category: "Funny"},
		{Type: models.TypeTruth, Content: "Pernahkah kamu pura-pura \"puas\" atau orgasme? Kapan?", Category: "Hot"},
		{Type: models.TypeTruth, Content: "Jika kita putus hari ini, apa hal pertama yang akan kamu lakukan besok?", Category: "Deep"},
		{Type: models.TypeTruth, Content: "Apa nama kontak paling aneh atau memalukan di HP-mu?", Category: "Funny"},
		{Type: models.TypeTruth, Content: "Apa bagian tubuhmu sendiri yang paling tidak kamu sukai (insecure)?", Category: "Deep"},
		{Type: models.TypeTruth, Content: "Sebutkan satu momen spesifik di mana kamu merasa sangat bosan denganku.", Category: "Deep"},
		{Type: models.TypeTruth, Content: "Apa jenis pakaian dalam (warna/model) yang paling kamu suka aku pakai?", Category: "Hot"},
		{Type: models.TypeTruth, Content: "Pernahkah kamu mengirim foto \"nakal\" kepada orang lain sebelum denganku?", Category: "Hot"},
		{Type: models.TypeTruth, Content: "Apa kebiasaan tidurku yang paling mengganggumu?", Category: "Funny"},
		{Type: models.TypeTruth, Content: "Siapa orang di masa lalu yang paling sulit kamu lupakan?", Category: "Deep"},
		{Type: models.TypeTruth, Content: "Apa hal \"kinky\" atau eksperimen seksual yang ingin kamu coba tapi takut mengatakannya?", Category: "Hot"},
		{Type: models.TypeTruth, Content: "Jika rumah terbakar, apa satu benda (selain HP/Dompet) yang kamu selamatkan?", Category: "Soft"},
		{Type: models.TypeTruth, Content: "Apa hal termanis yang pernah aku lakukan tapi aku mungkin tidak menyadarinya?", Category: "Soft"},
		{Type: models.TypeTruth, Content: "Pernahkah kamu mengintip HP-ku diam-diam saat aku tidur atau mandi?", Category: "Deep"},
		{Type: models.TypeTruth, Content: "Jika kamu bisa menukar satu sifat fisikku dengan selebriti, bagian apa dan dengan siapa?", Category: "Funny"},
		{Type: models.TypeTruth, Content: "Apa suara atau desahan yang paling kamu suka dengar dariku?", Category: "Hot"},
		{Type: models.TypeTruth, Content: "Apa kejadian masa kecil yang paling traumatis atau memalukan?", Category: "Deep"},
		{Type: models.TypeTruth, Content: "Menurutmu, siapa yang lebih mencintai dalam hubungan ini? Kamu atau aku?", Category: "Soft"},
		{Type: models.TypeTruth, Content: "Apa lagu yang kamu dengarkan saat sedang sedih atau galau?", Category: "Soft"},
		{Type: models.TypeTruth, Content: "Pernahkah kamu berbohong tentang di mana kamu berada saat kita sedang chatting?", Category: "Deep"},
		{Type: models.TypeTruth, Content: "Apa hal terbodoh yang pernah kamu lakukan karena mabuk atau emosi?", Category: "Funny"},
		{Type: models.TypeTruth, Content: "Bagaimana perasaanmu yang jujur tentang sahabat terdekatku?", Category: "Deep"},
		{Type: models.TypeTruth, Content: "Apa \"guilty pleasure\" (tontonan/lagu/makanan) kamu yang norak?", Category: "Funny"},
		{Type: models.TypeTruth, Content: "Apa mimpi teraneh yang pernah kamu alami tentang kita?", Category: "Funny"},

		// DARE Challenges
		{Type: models.TypeDare, Content: "Kirim foto selfie terjelekmu ke pasanganmu sekarang juga!", Category: "Funny"},
		{Type: models.TypeDare, Content: "Lakukan tarian goyang pinggul selama 30 detik sambil direkam video.", Category: "Funny"},
		{Type: models.TypeDare, Content: "Kirim pesan suara dengan suara yang paling seksi yang bisa kamu buat.", Category: "Hot"},
		{Type: models.TypeDare, Content: "Ungkapkan 3 hal yang paling kamu sukai dari pasanganmu dengan detail.", Category: "Soft"},
		{Type: models.TypeDare, Content: "Lakukan roleplay sebagai karakter favorit pasanganmu selama 2 menit.", Category: "Funny"},
		{Type: models.TypeDare, Content: "Kirim foto dengan pose yang paling menggoda yang bisa kamu buat.", Category: "Hot"},
		{Type: models.TypeDare, Content: "Baca dengan lantang pesan cinta yang kamu tulis untuk pasanganmu.", Category: "Soft"},
		{Type: models.TypeDare, Content: "Lakukan striptease mini (dengan pakaian yang masih lengkap) selama 1 menit.", Category: "Hot"},
		{Type: models.TypeDare, Content: "Rekam video di mana kamu menceritakan momen paling romantis yang pernah kamu alami bersama pasanganmu.", Category: "Soft"},
		{Type: models.TypeDare, Content: "Kirim 5 foto selfie dengan ekspresi berbeda-beda (lucu, seksi, sedih, marah, bahagia).", Category: "Funny"},
		{Type: models.TypeDare, Content: "Ucapkan 10 pujian untuk pasanganmu tanpa berhenti.", Category: "Soft"},
		{Type: models.TypeDare, Content: "Lakukan tantangan \"sexy walk\" di depan kamera selama 30 detik.", Category: "Hot"},
		{Type: models.TypeDare, Content: "Ganti status WhatsApp atau Bio Instagram kamu dengan tulisan \"Aku bucin banget\" selama 24 jam.", Category: "Funny"},
		{Type: models.TypeDare, Content: "Tirukan gaya bicara dan gerak-gerik pasanganmu saat sedang marah.", Category: "Funny"},
		{Type: models.TypeDare, Content: "Bisikkan hal paling kotor atau nakal yang bisa kamu pikirkan tepat di telinga pasanganmu.", Category: "Hot"},
		{Type: models.TypeDare, Content: "Tatap mata pasanganmu selama 60 detik tanpa berkedip dan tanpa tertawa.", Category: "Soft"},
		{Type: models.TypeDare, Content: "Telepon teman terdekatmu dan nyanyikan lagu \"Happy Birthday\" padahal ini bukan ulang tahunnya.", Category: "Funny"},
		{Type: models.TypeDare, Content: "Ambil es batu dan jalankan di area leher hingga dada pasanganmu tanpa menggunakan tangan (pakai mulut).", Category: "Hot"},
		{Type: models.TypeDare, Content: "Cium kening pasanganmu dengan lembut dan tahan selama 10 detik.", Category: "Soft"},
		{Type: models.TypeDare, Content: "Biarkan pasanganmu mengecek galeri fotomu selama 1 menit penuh.", Category: "Funny"},
		{Type: models.TypeDare, Content: "Berikan pijatan bahu yang sensual kepada pasanganmu selama 3 menit.", Category: "Hot"},
		{Type: models.TypeDare, Content: "Ajak pasanganmu berdansa slow motion tanpa musik selama 2 menit.", Category: "Soft"},
		{Type: models.TypeDare, Content: "Posting foto lama pasanganmu yang menurutmu lucu/aib ke story dengan caption \"Love you\".", Category: "Funny"},
		{Type: models.TypeDare, Content: "Gigit bibir bawahmu dengan gaya menggoda sambil menatap mata pasanganmu selama 10 detik.", Category: "Hot"},
		{Type: models.TypeDare, Content: "Gendong pasanganmu (bridal style atau di punggung) mengelilingi ruangan satu kali.", Category: "Funny"},
		{Type: models.TypeDare, Content: "Lakukan \"French Kiss\" selama 1 menit penuh tanpa berhenti.", Category: "Hot"},
		{Type: models.TypeDare, Content: "Tutup matamu dan tebak bagian tubuh pasangan yang disentuhkan ke wajahmu.", Category: "Hot"},
		{Type: models.TypeDare, Content: "Makan sepotong makanan kecil (biskuit/buah) dari mulut ke mulut tanpa menggunakan tangan.", Category: "Hot"},
		{Type: models.TypeDare, Content: "Biarkan pasanganmu menggelitikmu selama 30 detik dan kamu tidak boleh memberontak.", Category: "Funny"},
		{Type: models.TypeDare, Content: "Tulis nama pasanganmu menggunakan pantat di udara (seperti mengeja).", Category: "Funny"},
		{Type: models.TypeDare, Content: "Berikan pijatan kaki (foot massage) kepada pasangan selama 3 menit.", Category: "Soft"},
		{Type: models.TypeDare, Content: "Nyanyikan satu lagu dangdut atau lagu anak-anak dengan gaya serios/opera.", Category: "Funny"},
		{Type: models.TypeDare, Content: "Jilat leher pasanganmu dari bawah ke atas secara perlahan.", Category: "Hot"},
		{Type: models.TypeDare, Content: "Cium setiap jari tangan pasanganmu satu per satu dengan tatapan mata.", Category: "Soft"},
		{Type: models.TypeDare, Content: "Biarkan pasanganmu merapikan rambutmu atau memakaikan make-up (lipstick/bedak) dengan mata tertutup.", Category: "Funny"},
		{Type: models.TypeDare, Content: "Tirukan suara hewan (kucing, anjing, ayam) setiap kali kamu ingin bicara selama 2 putaran ke depan.", Category: "Funny"},
		{Type: models.TypeDare, Content: "Lepaskan satu item pakaian yang sedang kamu kenakan (aksesoris dihitung).", Category: "Hot"},
		{Type: models.TypeDare, Content: "Buat puisi dadakan tentang ketek/ketiak pasanganmu dan bacakan dengan romantis.", Category: "Funny"},
		{Type: models.TypeDare, Content: "Tatap mata pasangan dan katakan \"Aku cinta kamu\" dengan 3 intonasi berbeda (marah, sedih, gembira).", Category: "Soft"},
		{Type: models.TypeDare, Content: "Lakukan plank di atas pasanganmu (tindih-tindihan tapi tahan berat badanmu) selama 30 detik.", Category: "Hot"},
		{Type: models.TypeDare, Content: "Biarkan pasanganmu mencium area manapun yang dia inginkan selama 10 detik.", Category: "Hot"},
		{Type: models.TypeDare, Content: "Hubungi orang tua atau saudaramu dan bilang \"Aku kangen\" tanpa konteks lain, lalu tutup telepon.", Category: "Funny"},
		{Type: models.TypeDare, Content: "Berikan ciuman di pusar pasanganmu.", Category: "Hot"},
		{Type: models.TypeDare, Content: "Duduk di pangkuan pasanganmu selama 2 putaran permainan berikutnya.", Category: "Hot"},
		{Type: models.TypeDare, Content: "Deskripsikan pasanganmu hanya menggunakan kata sifat (adjektiva) selama 1 menit.", Category: "Soft"},
		{Type: models.TypeDare, Content: "Minum segelas air sampai habis tanpa menggunakan tangan (gelas dipegang pasangan).", Category: "Funny"},
		{Type: models.TypeDare, Content: "Peragakan pose model majalah dewasa di sofa/kasur.", Category: "Hot"},
		{Type: models.TypeDare, Content: "Ceritakan dongeng sebelum tidur singkat di mana pasanganmu adalah pahlawannya.", Category: "Soft"},
		{Type: models.TypeDare, Content: "Gunakan foto pasanganmu (yang menurut dia aib) sebagai wallpaper HP selama 1 hari.", Category: "Funny"},
		{Type: models.TypeDare, Content: "Bisikkan fantasi seksualmu yang paling sederhana ke telinga pasangan.", Category: "Hot"},
	}

	result := DB.Create(&questions)
	if result.Error != nil {
		log.Fatalf("Failed to seed questions: %v", result.Error)
	}

	log.Printf("Successfully seeded %d questions!", result.RowsAffected)
}
