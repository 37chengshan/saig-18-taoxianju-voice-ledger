from engine.voice_bookkeeping import parse_chinese_number, parse_voice_utterance


def test_spoken_amount_distinguishes_jiao_and_fen() -> None:
    assert parse_chinese_number("十八块五") == 18.5
    assert parse_chinese_number("十八元五十六") == 18.56
    assert parse_chinese_number("两百五") == 250


def test_mixed_sale_and_purchase_keep_their_signs() -> None:
    entries = parse_voice_utterance(
        "卖了10碗招牌鱼籽炸酱面，进货买面粉花了120元", entry_date="2026-12-18",
    )
    assert [(e["entry_type"], e["amount_cents"], e["signed_amount_yuan"]) for e in entries] == [
        ("income", 18000, 180), ("expense", 12000, -120),
    ]
    assert all(e["entry_date"] == "2026-12-18" for e in entries)


def test_blank_transcript_does_not_create_a_transaction() -> None:
    assert parse_voice_utterance("  \n ") == []
    assert parse_chinese_number("几块") is None
