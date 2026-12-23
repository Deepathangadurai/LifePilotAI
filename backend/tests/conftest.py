import pytest

@pytest.fixture(autouse=True)
def fresh():
    import test_api, main
    main.Base.metadata.create_all(main.engine)
    main.hits.clear()
